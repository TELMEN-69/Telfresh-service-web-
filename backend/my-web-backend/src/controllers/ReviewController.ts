import { Request, Response } from 'express';
import { ReviewService } from '../services/ReviewService';

/**
 * Review Controller
 * Handles HTTP requests for reviews and ratings
 */
export class ReviewController {
  private reviewService = new ReviewService();

  /**
   * Add or update a review
   * POST /api/reviews
   * Body: { serviceId: string, rating: number, comment?: string }
   */
  async addReview(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { serviceId, rating, comment } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!serviceId || !rating) {
        return res.status(400).json({
          success: false,
          message: 'Service ID and rating are required',
        });
      }

      const review = await this.reviewService.addReview(userId, serviceId, rating, comment);

      return res.status(201).json({
        success: true,
        message: 'Review submitted successfully',
        data: review,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to submit review',
      });
    }
  }

  /**
   * Get reviews for a service
   * GET /api/reviews/service/:serviceId
   * Query: { limit?: number, offset?: number }
   */
  async getServiceReviews(req: Request, res: Response) {
    try {
      const { serviceId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;

      const reviews = await this.reviewService.getServiceReviews(serviceId, limit, offset);

      return res.status(200).json({
        success: true,
        message: `Found ${reviews.total} reviews for this service`,
        data: reviews,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch reviews',
      });
    }
  }

  /**
   * Get user's reviews
   * GET /api/reviews/user
   * Query: { limit?: number, offset?: number }
   */
  async getUserReviews(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;

      const reviews = await this.reviewService.getUserReviews(userId, limit, offset);

      return res.status(200).json({
        success: true,
        message: `Found ${reviews.total} of your reviews`,
        data: reviews,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch user reviews',
      });
    }
  }

  /**
   * Delete a review
   * DELETE /api/reviews/:reviewId
   */
  async deleteReview(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { reviewId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      await this.reviewService.deleteReview(userId, reviewId);

      return res.status(200).json({
        success: true,
        message: 'Review deleted successfully',
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to delete review',
      });
    }
  }

  /**
   * Get service rating summary
   * GET /api/reviews/service/:serviceId/summary
   */
  async getServiceRatingSummary(req: Request, res: Response) {
    try {
      const { serviceId } = req.params;

      const summary = await this.reviewService.getServiceRatingSummary(serviceId);

      return res.status(200).json({
        success: true,
        data: summary,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch rating summary',
      });
    }
  }
}