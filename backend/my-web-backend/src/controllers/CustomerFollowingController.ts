import { Request, Response } from 'express';
import { CustomerFollowingService } from '../services/CustomerFollowingService';

export class CustomerFollowingController {
  private service = new CustomerFollowingService();

  followBusiness = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const customerId = String(actor.id);
      const businessId = String(req.params.businessId);

      await this.service.followBusiness(customerId, businessId);

      return res.status(201).json({ success: true, message: 'Business followed' });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to follow business' });
    }
  };

  unfollowBusiness = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const customerId = String(actor.id);
      const businessId = String(req.params.businessId);

      await this.service.unfollowBusiness(customerId, businessId);

      return res.status(200).json({ success: true, message: 'Business unfollowed' });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to unfollow business' });
    }
  };

  checkFollowing = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const customerId = String(actor.id);
      const businessId = String(req.params.businessId);

      const isFollowing = await this.service.isFollowing(customerId, businessId);

      return res.status(200).json({
        success: true,
        data: { isFollowing, businessId },
      });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to check following status' });
    }
  };
}
