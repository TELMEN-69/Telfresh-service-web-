import { Request, Response } from 'express';
import { UserActivityService } from '../services/UserActivityService';
import { UserActivity } from '../entities/UserActivity';

/**
 * User Activity Controller
 * Handles user activity history and analytics endpoints
 */
export class UserActivityController {
  private activityService = new UserActivityService();

  /**
   * Get user's activity history
   * GET /api/user-activity
   */
  async getUserActivity(req: Request, res: Response) {
    try {
      // Get user ID from JWT token (attached by auth middleware)
      const userId = (req as any).user?.id;

      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      // Optional date range filtering (for monthly history)
      // - month: "YYYY-MM"
      // - from/to: ISO date-time strings (or YYYY-MM-DD)
      let createdAtRange: { from?: Date; to?: Date } | undefined;

      const month =
        typeof req.query.month === 'string' && req.query.month.trim().length > 0 ? req.query.month.trim() : undefined;

      if (month) {
        const m = month.match(/^(\d{4})-(\d{2})$/);
        if (!m) {
          return res.status(400).json({
            success: false,
            message: 'Invalid month format. Expected YYYY-MM.',
          });
        }

        const year = parseInt(m[1], 10);
        const monthIndex = parseInt(m[2], 10) - 1;

        const from = new Date(year, monthIndex, 1, 0, 0, 0, 0);
        const to = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);

        createdAtRange = { from, to };
      } else {
        const fromRaw =
          typeof req.query.from === 'string' && req.query.from.trim().length > 0 ? req.query.from.trim() : undefined;
        const toRaw =
          typeof req.query.to === 'string' && req.query.to.trim().length > 0 ? req.query.to.trim() : undefined;

        const fromDate = fromRaw ? new Date(fromRaw) : undefined;
        const toDate = toRaw ? new Date(toRaw) : undefined;

        const fromValid = !fromRaw || !Number.isNaN(fromDate?.getTime());
        const toValid = !toRaw || !Number.isNaN(toDate?.getTime());

        if (!fromValid || !toValid) {
          return res.status(400).json({
            success: false,
            message: 'Invalid from/to date.',
          });
        }

        if (fromDate || toDate) {
          createdAtRange = { from: fromDate, to: toDate };
        }
      }

      const result = await this.activityService.getUserActivity(userId, limit, offset, createdAtRange);

      return res.status(200).json({
        success: true,
        message: 'User activity retrieved successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Error fetching user activity:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch user activity',
      });
    }
  }

  /**
   * Log user activity
   * POST /api/user-activity
   * Headers: { Authorization: "Bearer <jwt_token>" }
   * Body: { action, entityType, entityId, metadata? }
   */
  async logUserActivity(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized - User not authenticated',
        });
      }

      const { action, entityType, entityId, metadata } = req.body as {
        action?: UserActivity['action'];
        entityType?: string;
        entityId?: string;
        metadata?: Record<string, unknown>;
      };

      const allowedActions: UserActivity['action'][] = [
        'view_service',
        'click_category',
        'search',
        'favorite',
        'unfavorite',
        'book',
        'review',
        'share',
      ];

      if (!action || !allowedActions.includes(action)) {
        return res.status(400).json({
          success: false,
          message: 'Valid action is required',
        });
      }

      if (!entityType || typeof entityType !== 'string' || entityType.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'entityType is required',
        });
      }

      if (!entityId || typeof entityId !== 'string' || entityId.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'entityId is required',
        });
      }

      const activity = await this.activityService.logActivity(
        userId,
        action,
        entityType,
        entityId,
        metadata as Record<string, any> | undefined
      );

      return res.status(201).json({
        success: true,
        message: 'User activity logged successfully',
        data: activity,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to log user activity',
      });
    }
  }
}
