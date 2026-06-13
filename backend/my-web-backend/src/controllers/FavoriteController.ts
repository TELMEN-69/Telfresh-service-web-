import { Request, Response } from 'express';
import { FavoriteService } from '../services/FavoriteService';

/**
 * Favorite Controller
 * Handles HTTP requests for user favorites
 */
export class FavoriteController {
  private favoriteService = new FavoriteService();

  /**
   * Add service to favorites
   * POST /api/favorites
   * Body: { serviceId: string }
   */
  async addFavorite(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { serviceId } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!serviceId) {
        return res.status(400).json({
          success: false,
          message: 'Service ID is required',
        });
      }

      const favorite = await this.favoriteService.addFavorite(userId, serviceId);

      return res.status(201).json({
        success: true,
        message: 'Service added to favorites',
        data: favorite,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to add favorite',
      });
    }
  }

  /**
   * Remove service from favorites
   * DELETE /api/favorites/:serviceId
   */
  async removeFavorite(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { serviceId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      await this.favoriteService.removeFavorite(userId, serviceId);

      return res.status(200).json({
        success: true,
        message: 'Service removed from favorites',
        data: { serviceId },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to remove favorite',
      });
    }
  }

  /**
   * Add a business to the current user's followed favorites list.
   * POST /api/favorites/business/:businessId
   */
  async addBusinessFavorite(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { businessId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!businessId) {
        return res.status(400).json({
          success: false,
          message: 'Business ID is required',
        });
      }

      await this.favoriteService.addBusinessFavorite(userId, businessId);

      return res.status(201).json({
        success: true,
        message: 'Business followed',
        data: { businessId },
      });
    } catch (error: any) {
      const status = error?.message === 'Business not found' ? 404 : 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to follow business',
      });
    }
  }

  /**
   * Remove a business from the current user's followed favorites list.
   * DELETE /api/favorites/business/:businessId
   */
  async removeBusinessFavorite(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { businessId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!businessId) {
        return res.status(400).json({
          success: false,
          message: 'Business ID is required',
        });
      }

      await this.favoriteService.removeBusinessFavorite(userId, businessId);

      return res.status(200).json({
        success: true,
        message: 'Business unfollowed',
        data: { businessId },
      });
    } catch (error: any) {
      const status = error?.message === 'Business not found' ? 404 : 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to unfollow business',
      });
    }
  }

  /**
   * Get user's favorites
   * GET /api/favorites
   */
  async getUserFavorites(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const favorites = await this.favoriteService.getUserFavorites(userId);

      return res.status(200).json({
        success: true,
        message: `Found ${favorites.length} favorite services`,
        data: {
          favorites,
          count: favorites.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch favorites',
      });
    }
  }

  /**
   * Get current user's full favorites list (services + followed businesses).
   * GET /api/favorites/me
   */
  async getMyFavorites(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const result = await this.favoriteService.getMyFavorites(userId);

      return res.status(200).json({
        success: true,
        message: `Found ${result.count} favorites`,
        data: result,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch favorites',
      });
    }
  }

  /**
   * Check if service is favorited
   * GET /api/favorites/check/:serviceId
   */
  async checkFavorite(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { serviceId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const isFavorited = await this.favoriteService.isFavorited(userId, serviceId);

      return res.status(200).json({
        success: true,
        data: {
          isFavorited,
          serviceId,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to check favorite status',
      });
    }
  }

  /**
   * Check if a business is followed/favorited.
   * GET /api/favorites/business/:businessId/check
   */
  async checkBusinessFavorite(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { businessId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const isFavorited = await this.favoriteService.isFollowingBusiness(userId, businessId);

      return res.status(200).json({
        success: true,
        data: {
          isFavorited,
          businessId,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to check favorite status',
      });
    }
  }
}
