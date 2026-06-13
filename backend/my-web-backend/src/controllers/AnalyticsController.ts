import { Request, Response } from 'express';
import { AnalyticsService } from '../services/AnalyticsService';

/**
 * Analytics Controller
 * Handles HTTP requests for analytics and admin dashboard
 */
export class AnalyticsController {
  private analyticsService = new AnalyticsService();

  /**
   * Get dashboard overview
   * GET /api/analytics/dashboard
   */
  async getDashboardOverview(req: Request, res: Response) {
    try {
      const overview = await this.analyticsService.getDashboardOverview();

      return res.status(200).json({
        success: true,
        data: overview,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch dashboard data',
      });
    }
  }

  /**
   * Get popular categories
   * GET /api/analytics/categories
   * Query: { limit?: number }
   */
  async getPopularCategories(req: Request, res: Response) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

      const categories = await this.analyticsService.getPopularCategories(limit);

      return res.status(200).json({
        success: true,
        message: `Found ${categories.length} popular categories`,
        data: {
          categories,
          count: categories.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch category analytics',
      });
    }
  }

  /**
   * Get top services
   * GET /api/analytics/services
   * Query: { limit?: number }
   */
  async getTopServices(req: Request, res: Response) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

      const services = await this.analyticsService.getTopServices(limit);

      return res.status(200).json({
        success: true,
        message: `Found ${services.length} top services`,
        data: {
          services,
          count: services.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch service analytics',
      });
    }
  }

  /**
   * Get user engagement metrics
   * GET /api/analytics/engagement
   * Query: { days?: number }
   */
  async getUserEngagement(req: Request, res: Response) {
    try {
      const days = req.query.days ? parseInt(req.query.days as string) : 30;

      const engagement = await this.analyticsService.getUserEngagement(days);

      return res.status(200).json({
        success: true,
        data: engagement,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch engagement metrics',
      });
    }
  }

  /**
   * Get recommendation performance
   * GET /api/analytics/recommendations
   * Query: { days?: number }
   */
  async getRecommendationPerformance(req: Request, res: Response) {
    try {
      const days = req.query.days ? parseInt(req.query.days as string) : 30;

      const performance = await this.analyticsService.getRecommendationPerformance(days);

      return res.status(200).json({
        success: true,
        data: performance,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch recommendation analytics',
      });
    }
  }

  /**
   * Get booking trends
   * GET /api/analytics/bookings
   * Query: { days?: number }
   */
  async getBookingTrends(req: Request, res: Response) {
    try {
      const days = req.query.days ? parseInt(req.query.days as string) : 30;

      const trends = await this.analyticsService.getBookingTrends(days);

      return res.status(200).json({
        success: true,
        data: trends,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch booking trends',
      });
    }
  }
}