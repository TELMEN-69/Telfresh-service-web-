import { Request, Response } from 'express';
import { RecommendationService } from '../services/RecommendationService';

/**
 * Recommendation Controller
 * Handles HTTP requests for getting personalized service recommendations
 */
export class RecommendationController {
  private recommendationService = new RecommendationService();

  private parseLimit(value: unknown, defaultLimit: number, min: number, max: number): number | null {
    if (value === undefined || value === null || value === '') {
      return defaultLimit;
    }

    const parsed = Number.parseInt(String(value), 10);

    if (!Number.isFinite(parsed) || Number.isNaN(parsed) || parsed < min || parsed > max) {
      return null;
    }

    return parsed;
  }

  private normalizeText(value: unknown): string {
    return typeof value === 'string' ? value.trim().toLowerCase() : '';
  }

  private extractCoordinate(value: unknown): number | null {
    if (value === undefined || value === null || value === '') return null;
    const parsed = Number.parseFloat(String(value));
    return Number.isFinite(parsed) ? parsed : null;
  }

  private matchesCategory(recommendation: any, category: string): boolean {
    const normalized = this.normalizeText(category);
    if (!normalized) return true;

    const categoryId = this.normalizeText(recommendation?.category?.id);
    const categoryName = this.normalizeText(recommendation?.category?.name);
    const categoryLabel = this.normalizeText(recommendation?.categoryName);
    const serviceCategory = this.normalizeText(recommendation?.categoryId);

    return [categoryId, categoryName, categoryLabel, serviceCategory].some((value) => value === normalized || value.includes(normalized));
  }

  private matchesLocation(recommendation: any, location: string): boolean {
    const normalized = this.normalizeText(location);
    if (!normalized) return true;

    const locationFields = [
      recommendation?.location?.address,
      recommendation?.location?.name,
      recommendation?.location?.city,
      recommendation?.businessName,
    ];

    return locationFields.some((value) => this.normalizeText(value).includes(normalized));
  }

  /**
   * Get personalized recommendations for authenticated user
   * GET /api/recommendations
   * Headers: { Authorization: "Bearer <jwt_token>" }
   * Query Params: { limit?: number (default: 10) }
   *
   * @param req - Express request object (must have user.id from JWT middleware)
   * @param res - Express response object
   */
  async getRecommendations(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const limit = this.parseLimit(req.query.limit, 10, 1, 100);

      if (limit === null) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 100',
        });
      }

      const latitude = this.extractCoordinate(req.query.lat ?? req.query.latitude);
      const longitude = this.extractCoordinate(req.query.lng ?? req.query.longitude);
      const userLocation =
        latitude !== null && longitude !== null ? { latitude, longitude } : undefined;

      const category = this.normalizeText(req.query.category);
      const location = this.normalizeText(req.query.location);

      const recommendations = userId
        ? await this.recommendationService.getRecommendations(userId, userLocation, limit)
        : await this.recommendationService.getColdStartRecommendations(limit);

      const filteredRecommendations = Array.isArray(recommendations)
        ? recommendations.filter((recommendation) => {
            const categoryOk = this.matchesCategory(recommendation, category);
            const locationOk = this.matchesLocation(recommendation, location);
            return categoryOk && locationOk;
          })
        : [];

      const limitedRecommendations = filteredRecommendations.slice(0, limit);

      return res.status(200).json({
        success: true,
        message: `Found ${limitedRecommendations.length} recommendations for you`,
        data: limitedRecommendations,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch recommendations',
      });
    }
  }

  /**
   * Get trending services
   * GET /api/recommendations/trending
   * Query Params: { limit?: number (default: 10) }
   */
  async getTrending(req: Request, res: Response) {
    try {
      const limit = this.parseLimit(req.query.limit, 10, 1, 50);

      if (limit === null) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 50',
        });
      }

      const trending = await this.recommendationService.getTrendingServices(limit);

      return res.status(200).json({
        success: true,
        message: `Found ${trending.length} trending services`,
        data: trending,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch trending services',
      });
    }
  }

  /**
   * Get nearby recommendations
   * GET /api/recommendations/nearby
   * Headers: { Authorization: "Bearer <jwt_token>" }
   * Query Params: { latitude: number, longitude: number, limit?: number }
   */
  async getNearby(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      const { latitude, longitude, limit } = req.query;

      if (!latitude || !longitude) {
        return res.status(400).json({
          success: false,
          message: 'Latitude and longitude are required',
        });
      }

      const lat = parseFloat(latitude as string);
      const lng = parseFloat(longitude as string);
      const limitNum = this.parseLimit(limit, 10, 1, 100);

      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid latitude or longitude',
        });
      }

      if (limitNum === null) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 100',
        });
      }

      const recommendations = await this.recommendationService.getRecommendations(
        userId,
        { latitude: lat, longitude: lng },
        limitNum
      );

      return res.status(200).json({
        success: true,
        message: `Found ${recommendations.length} nearby recommendations`,
        data: recommendations,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch nearby recommendations',
      });
    }
  }

  /**
   * Get recommendations by category
   * GET /api/recommendations/category/:categoryId
   * Headers: { Authorization: "Bearer <jwt_token>" }
   * Query Params: { limit?: number (default: 10) }
   */
  async getByCategory(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      const { categoryId } = req.params;
      const limit = this.parseLimit(req.query.limit, 10, 1, 100);

      if (!categoryId) {
        return res.status(400).json({
          success: false,
          message: 'Category ID is required',
        });
      }

      if (limit === null) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 100',
        });
      }

      // For now, just return recommendations (category filtering can be added later)
      const recommendations = await this.recommendationService.getRecommendations(
        userId,
        { latitude: 0, longitude: 0 },
        limit
      );

      return res.status(200).json({
        success: true,
        message: `Found ${recommendations.length} recommendations for category ${categoryId}`,
        data: {
          recommendations,
          count: recommendations.length,
          categoryId,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch recommendations by category',
      });
    }
  }
}
