import { Request, Response } from 'express';
import { SearchService } from '../services/SearchService';

/**
 * Search Controller
 * Handles HTTP requests for smart search functionality
 */
export class SearchController {
  private searchService = new SearchService();

  /**
   * Perform smart search
   * GET /api/search
   * Query params: q, categoryId, locationId, minPrice, maxPrice, lat, lng, radius, sortBy, limit, offset
   */
  async searchServices(req: Request, res: Response) {
    try {
      const {
        q: query,
        categoryId,
        locationId,
        minPrice,
        maxPrice,
        lat: latitude,
        lng: longitude,
        radius,
        sortBy,
        limit,
        offset,
      } = req.query;

      const userId = (req as any).user?.id;

      const searchParams = {
        query: query as string,
        categoryId: categoryId as string,
        locationId: locationId as string,
        minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
        latitude: latitude ? parseFloat(latitude as string) : undefined,
        longitude: longitude ? parseFloat(longitude as string) : undefined,
        radius: radius ? parseFloat(radius as string) : 10,
        sortBy: (sortBy as 'relevance' | 'rating' | 'price' | 'distance' | 'newest') || 'relevance',
        limit: limit ? parseInt(limit as string) : 20,
        offset: offset ? parseInt(offset as string) : 0,
        userId,
      };

      // Validate parameters
      if (searchParams.minPrice !== undefined && searchParams.minPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Minimum price cannot be negative',
        });
      }

      if (searchParams.maxPrice !== undefined && searchParams.maxPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Maximum price cannot be negative',
        });
      }

      if (searchParams.minPrice !== undefined && searchParams.maxPrice !== undefined &&
          searchParams.minPrice > searchParams.maxPrice) {
        return res.status(400).json({
          success: false,
          message: 'Minimum price cannot be greater than maximum price',
        });
      }

      if (searchParams.latitude !== undefined && (searchParams.latitude < -90 || searchParams.latitude > 90)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid latitude',
        });
      }

      if (searchParams.longitude !== undefined && (searchParams.longitude < -180 || searchParams.longitude > 180)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid longitude',
        });
      }

      if (searchParams.limit < 1 || searchParams.limit > 100) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 100',
        });
      }

      const results = await this.searchService.searchServices(searchParams);

      return res.status(200).json({
        success: true,
        message: `Found ${results.total} services matching your search`,
        data: results,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Search failed',
      });
    }
  }

  /**
   * Get search suggestions
   * GET /api/search/suggestions
   * Query: q, limit
   */
  async getSearchSuggestions(req: Request, res: Response) {
    try {
      const { q: query, limit } = req.query;

      if (!query || typeof query !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Query parameter is required',
        });
      }

      const limitNum = limit ? parseInt(limit as string) : 10;
      if (limitNum < 1 || limitNum > 20) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 20',
        });
      }

      const suggestions = await this.searchService.getSearchSuggestions(query, limitNum);

      return res.status(200).json({
        success: true,
        data: {
          suggestions,
          count: suggestions.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to get suggestions',
      });
    }
  }

  /**
   * Get popular search terms
   * GET /api/search/popular
   * Query: limit
   */
  async getPopularSearches(req: Request, res: Response) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

      if (limit < 1 || limit > 20) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 20',
        });
      }

      const popularSearches = await this.searchService.getPopularSearches(limit);

      return res.status(200).json({
        success: true,
        data: {
          popularSearches,
          count: popularSearches.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to get popular searches',
      });
    }
  }
}