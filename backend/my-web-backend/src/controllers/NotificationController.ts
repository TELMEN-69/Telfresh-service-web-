import { Request, Response } from 'express';
import { NotificationService } from '../services/NotificationService';

export class NotificationController {
  private service = new NotificationService();

  getMyNotifications = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const recipientId = String(actor.id);
      const result = await this.service.getMyNotifications(recipientId);

      return res.status(200).json({
        success: true,
        data: {
          notifications: result.notifications,
          unreadCount: result.unreadCount,
        },
      });
    } catch (e: any) {
      return res.status(400).json({ success: false, message: e?.message || 'Failed to fetch notifications' });
    }
  };

  getUnreadCount = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const recipientId = String(actor.id);
      const unreadCount = await this.service.getUnreadCount(recipientId);

      return res.status(200).json({
        success: true,
        data: {
          unreadCount,
        },
      });
    } catch (e: any) {
      return res.status(400).json({ success: false, message: e?.message || 'Failed to fetch unread count' });
    }
  };

  markNotificationAsRead = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const recipientId = String(actor.id);
      const notificationId = String(req.params.notificationId);

      const affected = await this.service.markNotificationAsRead(recipientId, notificationId);

      return res.status(200).json({
        success: true,
        message: 'Notification marked as read',
        data: { notificationId, affected },
      });
    } catch (e: any) {
      return res.status(400).json({ success: false, message: e?.message || 'Failed to mark notification as read' });
    }
  };

  markAllNotificationsAsRead = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const recipientId = String(actor.id);
      const affected = await this.service.markAllNotificationsAsRead(recipientId);

      return res.status(200).json({
        success: true,
        message: 'All notifications marked as read',
        data: { affected },
      });
    } catch (e: any) {
      return res.status(400).json({ success: false, message: e?.message || 'Failed to mark all as read' });
    }
  };
}
