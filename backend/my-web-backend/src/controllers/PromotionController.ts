import { Request, Response } from 'express';
import { PromotionService } from '../services/PromotionService';
import { isGmailAddress } from '../utils/emailValidation';
import { uploadImageToCloudinary } from '../utils/cloudinaryUpload';
import { PromotionStatus, PromotionTargetSegment } from '../entities/Promotion';

type PromotionPayload = {
  title?: string;
  description?: string;
  imageUrl?: string | null;
  redirectUrl?: string | null;
  targetUrl?: string | null;
  businessId?: string;
  serviceId?: string | null;
  discountPercent?: number | null;
  budget?: number | string | null;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  validUntil?: string | Date | null;
  targetSegments?: PromotionTargetSegment[];
  status?: PromotionStatus;
  createdByRole?: string | null;
};

type UpdatePromotionBody = PromotionPayload;

function parseDateOrThrow(value: unknown, fieldName: string): Date {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    const err: Error & { status?: number } = new Error(`${fieldName} is invalid`);
    err.status = 400;
    throw err;
  }
  return date;
}

function parseOptionalDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  return parseDateOrThrow(value, 'date');
}

export class PromotionController {
  private promotionService = new PromotionService();

  private assertBusinessUserOrThrow(req: Request): string {
    const actor = (req as any).user;
    if (!actor?.id || !actor?.role) {
      const err: Error & { status?: number } = new Error('Unauthorized');
      err.status = 401;
      throw err;
    }

    if (actor.role !== 'businessman' && actor.role !== 'admin') {
      const err: Error & { status?: number } = new Error('Access denied. Businessman privileges required.');
      err.status = 403;
      throw err;
    }

    if (typeof actor.email === 'string' && actor.email.length > 0 && actor.role === 'businessman' && !isGmailAddress(actor.email)) {
      const err: Error & { status?: number } = new Error(
        'Бизнесийн данс үүсгэх/удирдахад Gmail хаяг шаардлагатай (ж: name@gmail.com).'
      );
      err.status = 403;
      throw err;
    }

    return String(actor.id);
  }

  private assertAdminOrThrow(req: Request): string {
    const actor = (req as any).user;
    if (!actor?.id || !actor?.role) {
      const err: Error & { status?: number } = new Error('Unauthorized');
      err.status = 401;
      throw err;
    }

    if (actor.role !== 'admin') {
      const err: Error & { status?: number } = new Error('Access denied. Admin privileges required.');
      err.status = 403;
      throw err;
    }

    return String(actor.id);
  }

  private parseValidUntil(value: string | Date): Date {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) {
      const err: Error & { status?: number } = new Error('Invalid validUntil date');
      err.status = 400;
      throw err;
    }
    return d;
  }

  private normalizeTargetSegments(value: unknown): PromotionTargetSegment[] {
    if (!Array.isArray(value)) {
      const err: Error & { status?: number } = new Error('targetSegments must be an array');
      err.status = 400;
      throw err;
    }

    const allowed: PromotionTargetSegment[] = ['all', 'new', 'loyal', 'lapsed'];
    const out = value
      .map((x) => String(x))
      .filter((x) => allowed.includes(x as PromotionTargetSegment)) as PromotionTargetSegment[];

    if (out.length === 0) return ['all'];
    return out;
  }

  private async normalizeImageUrl(imageUrl: string | null | undefined): Promise<string | null> {
    if (typeof imageUrl !== 'string') return imageUrl ?? null;

    const trimmed = imageUrl.trim();
    if (trimmed.length === 0) return null;

    if (trimmed.startsWith('data:image/')) {
      return uploadImageToCloudinary(trimmed, {
        folder: 'promotions',
        optimize: true,
        maxWidth: 1200,
      });
    }

    return trimmed;
  }

  private parseBody(body: PromotionPayload, options: { requireTitle?: boolean; requireDescription?: boolean; requireValidUntil?: boolean } = {}) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (options.requireTitle && !title) {
      const err: Error & { status?: number } = new Error('title is required');
      err.status = 400;
      throw err;
    }

    if (options.requireDescription && !description) {
      const err: Error & { status?: number } = new Error('description is required');
      err.status = 400;
      throw err;
    }

    const hasValidUntil = body.validUntil !== undefined && body.validUntil !== null && body.validUntil !== '';
    if (options.requireValidUntil && !hasValidUntil) {
      const err: Error & { status?: number } = new Error('validUntil is required');
      err.status = 400;
      throw err;
    }

    return {
      title,
      description,
      businessId: typeof body.businessId === 'string' ? body.businessId.trim() : '',
      serviceId: typeof body.serviceId === 'string' ? body.serviceId.trim() : null,
      imageUrl: body.imageUrl ?? null,
      redirectUrl: typeof body.redirectUrl === 'string' ? body.redirectUrl.trim() : null,
      targetUrl: typeof body.targetUrl === 'string' ? body.targetUrl.trim() : null,
      discountPercent: body.discountPercent ?? null,
      budget: body.budget ?? null,
      startDate: parseOptionalDate(body.startDate),
      endDate: parseOptionalDate(body.endDate),
      validUntil: hasValidUntil ? this.parseValidUntil(body.validUntil as string | Date) : null,
      targetSegments: this.normalizeTargetSegments(body.targetSegments),
      status: body.status ?? 'pending',
      createdByRole: body.createdByRole ?? null,
    };
  }

  private async buildCreateInput(body: PromotionPayload, options: { requireBusinessId?: boolean } = {}) {
    const parsed = this.parseBody(body, { requireTitle: true, requireDescription: true, requireValidUntil: true });

    if (options.requireBusinessId && !parsed.businessId) {
      const err: Error & { status?: number } = new Error('businessId is required');
      err.status = 400;
      throw err;
    }

    const imageUrl = await this.normalizeImageUrl(parsed.imageUrl);

    return {
      businessId: parsed.businessId,
      serviceId: parsed.serviceId,
      title: parsed.title,
      description: parsed.description,
      imageUrl,
      redirectUrl: parsed.redirectUrl || null,
      targetUrl: parsed.targetUrl || null,
      budget: parsed.budget ?? null,
      startDate: parsed.startDate ?? null,
      endDate: parsed.endDate ?? null,
      validUntil: parsed.validUntil as Date,
      discountPercent: parsed.discountPercent ?? null,
      targetSegments: parsed.targetSegments,
      status: parsed.status,
      createdByRole: parsed.createdByRole ?? null,
    };
  }

  private async buildUpdateInput(body: PromotionPayload) {
    const parsed = this.parseBody(body, {});

    return {
      title: parsed.title || undefined,
      description: parsed.description || undefined,
      imageUrl: await this.normalizeImageUrl(parsed.imageUrl),
      redirectUrl: parsed.redirectUrl || null,
      targetUrl: parsed.targetUrl || null,
      budget: parsed.budget ?? null,
      startDate: parsed.startDate ?? null,
      endDate: parsed.endDate ?? null,
      validUntil: parsed.validUntil ?? undefined,
      discountPercent: parsed.discountPercent ?? null,
      serviceId: parsed.serviceId ?? null,
      targetSegments: parsed.targetSegments,
      status: parsed.status,
      createdByRole: parsed.createdByRole ?? null,
    };
  }

  createPromotion = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const businessId = String(req.params.businessId);

      const input = await this.buildCreateInput(
        {
          ...req.body,
          businessId,
        },
        { requireBusinessId: true }
      );

      const promotion = await this.promotionService.createPromotion(ownerId, input);
      return res.status(201).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to create promotion' });
    }
  };

  createMyPromotion = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const input = await this.buildCreateInput(req.body, { requireBusinessId: true });

      const promotion = await this.promotionService.createPromotion(ownerId, input);
      return res.status(201).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to create promotion' });
    }
  };

  listBusinessPromotions = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const businessId = String(req.params.businessId);

      const promotions = await this.promotionService.listBusinessPromotions(ownerId, businessId);
      return res.status(200).json({ success: true, data: { promotions } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to fetch promotions' });
    }
  };

  listMyPromotions = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const promotions = await this.promotionService.listMyPromotions(ownerId);
      return res.status(200).json({ success: true, data: { promotions } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to fetch promotions' });
    }
  };

  getPublicBusinessPromotions = async (req: Request, res: Response) => {
    try {
      const businessId = String(req.params.businessId);

      const promotions = await this.promotionService.getPublicPromotions(businessId);
      return res.status(200).json({ success: true, data: { promotions } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to fetch promotions' });
    }
  };

  updatePromotion = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const promotionId = String(req.params.promotionId);

      const input = await this.buildUpdateInput(req.body);
      const promotion = await this.promotionService.updatePromotion(ownerId, promotionId, input);

      return res.status(200).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to update promotion' });
    }
  };

  updateMyPromotion = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const promotionId = String(req.params.promotionId);

      const input = await this.buildUpdateInput(req.body);
      const promotion = await this.promotionService.updatePromotion(ownerId, promotionId, input);

      return res.status(200).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to update promotion' });
    }
  };

  deletePromotion = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const promotionId = String(req.params.promotionId);

      await this.promotionService.deletePromotion(ownerId, promotionId);
      return res.status(200).json({ success: true, message: 'Promotion deleted successfully' });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to delete promotion' });
    }
  };

  deleteMyPromotion = async (req: Request, res: Response) => {
    try {
      const ownerId = this.assertBusinessUserOrThrow(req);
      const promotionId = String(req.params.promotionId);

      await this.promotionService.deletePromotion(ownerId, promotionId);
      return res.status(200).json({ success: true, message: 'Promotion deleted successfully' });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to delete promotion' });
    }
  };

  adminListPromotions = async (req: Request, res: Response) => {
    try {
      this.assertAdminOrThrow(req);

      const promotions = await this.promotionService.adminListPromotions({
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        status:
          typeof req.query.status === 'string' && req.query.status.length > 0
            ? (req.query.status as PromotionStatus | 'all')
            : undefined,
        businessId: typeof req.query.businessId === 'string' ? req.query.businessId : undefined,
      });

      return res.status(200).json({ success: true, data: { promotions } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to fetch promotions' });
    }
  };

  adminCreatePromotion = async (req: Request, res: Response) => {
    try {
      const adminId = this.assertAdminOrThrow(req);
      const input = await this.buildCreateInput(req.body, { requireBusinessId: true });

      const promotion = await this.promotionService.adminCreatePromotion(input, adminId);
      return res.status(201).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to create promotion' });
    }
  };

  adminUpdatePromotion = async (req: Request, res: Response) => {
    try {
      this.assertAdminOrThrow(req);
      const promotionId = String(req.params.id ?? req.params.promotionId);
      const input = await this.buildUpdateInput(req.body);

      const promotion = await this.promotionService.adminUpdatePromotion(promotionId, input);
      return res.status(200).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to update promotion' });
    }
  };

  approvePromotion = async (req: Request, res: Response) => {
    try {
      const adminId = this.assertAdminOrThrow(req);
      const promotionId = String(req.params.id ?? req.params.promotionId);

      const promotion = await this.promotionService.approvePromotion(adminId, promotionId);
      return res.status(200).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to approve promotion' });
    }
  };

  rejectPromotion = async (req: Request, res: Response) => {
    try {
      const adminId = this.assertAdminOrThrow(req);
      const promotionId = String(req.params.id ?? req.params.promotionId);
      const rejectionReason = typeof req.body?.reason === 'string' ? req.body.reason : typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason : null;

      const promotion = await this.promotionService.rejectPromotion(adminId, promotionId, rejectionReason);
      return res.status(200).json({ success: true, data: { promotion } });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to reject promotion' });
    }
  };

  adminDeletePromotion = async (req: Request, res: Response) => {
    try {
      this.assertAdminOrThrow(req);
      const promotionId = String(req.params.id ?? req.params.promotionId);

      await this.promotionService.adminDeletePromotion(promotionId);
      return res.status(200).json({ success: true, message: 'Promotion deleted successfully' });
    } catch (e: any) {
      const status = typeof e?.status === 'number' ? e.status : 400;
      return res.status(status).json({ success: false, message: e?.message || 'Failed to delete promotion' });
    }
  };

  getMyPromotionNotifications = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }
      const customerId = String(actor.id);

      const result = await this.promotionService.getMyNotifications(customerId);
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

  markPromotionNotificationAsRead = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }
      const customerId = String(actor.id);
      const notificationId = String(req.params.notificationId);

      await this.promotionService.markNotificationAsRead(customerId, notificationId);
      return res.status(200).json({
        success: true,
        message: 'Notification marked as read',
        data: { notificationId },
      });
    } catch (e: any) {
      return res.status(400).json({ success: false, message: e?.message || 'Failed to mark notification as read' });
    }
  };

  markAllPromotionNotificationsAsRead = async (req: Request, res: Response) => {
    try {
      const actor = (req as any).user;
      if (!actor?.id) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }
      const customerId = String(actor.id);

      const affected = await this.promotionService.markAllNotificationsAsRead(customerId);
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
