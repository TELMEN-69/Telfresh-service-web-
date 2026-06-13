import { Request, Response } from 'express';
import { UserInterestService } from '../services/UserInterestService';

type UpdateInterestsBody = {
  categoryIds?: string[];
};

export class UserInterestController {
  private userInterestService = new UserInterestService();

  private getAuthenticatedUserId(req: Request): string | null {
    return (req as any).user?.id ? String((req as any).user.id) : null;
  }

  private async handleGetInterests(req: Request, res: Response) {
    try {
      const userId = this.getAuthenticatedUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      const interests = await this.userInterestService.getUserInterests(userId);

      return res.status(200).json({
        success: true,
        message: `Found ${interests.length} user interests`,
        data: {
          interests,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch user interests',
      });
    }
  }

  private async handleSetInterests(req: Request, res: Response) {
    try {
      const userId = this.getAuthenticatedUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      const body = req.body as UpdateInterestsBody;
      const categoryIds = Array.isArray(body?.categoryIds) ? body.categoryIds : null;

      if (!categoryIds) {
        return res.status(400).json({
          success: false,
          message: 'categoryIds array is required',
        });
      }

      const interests = await this.userInterestService.setUserInterests(userId, categoryIds);

      return res.status(200).json({
        success: true,
        message: `Set ${interests.length} user interests`,
        data: {
          interests,
        },
      });
    } catch (error: any) {
      const message = error?.message || 'Failed to set user interests';
      const status = message.startsWith('Invalid category IDs') ? 400 : 500;

      return res.status(status).json({
        success: false,
        message,
      });
    }
  }

  async getMyInterests(req: Request, res: Response) {
    return this.handleGetInterests(req, res);
  }

  async updateMyInterests(req: Request, res: Response) {
    return this.handleSetInterests(req, res);
  }

  async getUserInterests(req: Request, res: Response) {
    try {
      const userId = this.getAuthenticatedUserId(req);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      const interests = await this.userInterestService.getUserInterests(userId);

      return res.status(200).json({
        success: true,
        message: `Found ${interests.length} user interests`,
        data: interests,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch user interests',
      });
    }
  }

  async setUserInterests(req: Request, res: Response) {
    try {
      const userId = this.getAuthenticatedUserId(req);
      const { categoryIds } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      if (!categoryIds || !Array.isArray(categoryIds)) {
        return res.status(400).json({
          success: false,
          message: 'categoryIds array is required',
        });
      }

      const interests = await this.userInterestService.setUserInterests(userId, categoryIds);

      return res.status(200).json({
        success: true,
        message: `Set ${interests.length} user interests`,
        data: interests,
      });
    } catch (error: any) {
      const message = error?.message || 'Failed to set user interests';
      const status = message.startsWith('Invalid category IDs') ? 400 : 500;

      return res.status(status).json({
        success: false,
        message,
      });
    }
  }

  async addInterest(req: Request, res: Response) {
    try {
      const userId = this.getAuthenticatedUserId(req);
      const { categoryId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      if (!categoryId) {
        return res.status(400).json({
          success: false,
          message: 'Category ID is required',
        });
      }

      const interest = await this.userInterestService.addInterest(userId, categoryId);

      return res.status(201).json({
        success: true,
        message: 'Interest added successfully',
        data: interest,
      });
    } catch (error: any) {
      const message = error?.message || 'Failed to add interest';
      const status = message === 'Category not found' ? 400 : 500;

      return res.status(status).json({
        success: false,
        message,
      });
    }
  }

  async removeInterest(req: Request, res: Response) {
    try {
      const userId = this.getAuthenticatedUserId(req);
      const { categoryId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      if (!categoryId) {
        return res.status(400).json({
          success: false,
          message: 'Category ID is required',
        });
      }

      await this.userInterestService.removeInterest(userId, categoryId);

      return res.status(200).json({
        success: true,
        message: 'Interest removed successfully',
      });
    } catch (error: any) {
      const message = error?.message || 'Failed to remove interest';
      const status = message === 'Interest not found' ? 404 : 500;

      return res.status(status).json({
        success: false,
        message,
      });
    }
  }
}
