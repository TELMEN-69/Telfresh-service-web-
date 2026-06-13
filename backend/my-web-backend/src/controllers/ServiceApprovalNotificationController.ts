import { Request, Response } from 'express';
import { ServiceApprovalNotificationService } from '../services/ServiceApprovalNotificationService';

export class ServiceApprovalNotificationController {
  private service = new ServiceApprovalNotificationService();

  getMyServiceApprovalNotifications = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const customerId = String(actor.id);
      const result = await this.service.getMyNotifications(customerId);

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

  markServiceApprovalNotificationAsRead = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const customerId = String(actor.id);
      const notificationId = String(req.params.notificationId);

      const affected = await this.service.markNotificationAsRead(customerId, notificationId);

      return res.status(200).json({
        success: true,
        message: 'Notification marked as read',
        data: { notificationId, affected },
      });
    } catch (e: any) {
      return res.status(400).json({ success: false, message: e?.message || 'Failed to mark notification as read' });
    }
  };

  markAllServiceApprovalNotificationsAsRead = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const customerId = String(actor.id);

      const affected = await this.service.markAllNotificationsAsRead(customerId);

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
