import { In } from 'typeorm';
import { AppDataSource } from '../../data-source';
import { Business } from '../entities/Business';
import { CustomerFollowing } from '../entities/CustomerFollowing';
import { Promotion, PromotionStatus, PromotionTargetSegment } from '../entities/Promotion';
import { PromotionNotification } from '../entities/PromotionNotification';
import { User } from '../entities/User';
import { NotificationService } from './NotificationService';

type PromotionOwnerScope = {
  ownerId: string;
  businessIds: string[];
};

type PromotionListItem = Pick<
  Promotion,
  | 'id'
  | 'businessId'
  | 'serviceId'
  | 'ownerId'
  | 'createdBy'
  | 'title'
  | 'description'
  | 'imageUrl'
  | 'redirectUrl'
  | 'targetUrl'
  | 'discountPercent'
  | 'budget'
  | 'startDate'
  | 'endDate'
  | 'validUntil'
  | 'targetSegments'
  | 'createdAt'
  | 'updatedAt'
  | 'status'
  | 'approvedBy'
  | 'approvedAt'
  | 'rejectedBy'
  | 'rejectedAt'
  | 'rejectionReason'
  | 'reviewedBy'
  | 'createdByRole'
  | 'views'
  | 'clicks'
  | 'reachCount'
> & {
  businessName?: string | null;
  ownerName?: string | null;
  targetLink?: string | null;
  rejectReason?: string | null;
};

type CreatePromotionInput = {
  businessId: string;
  serviceId?: string | null;
  title: string;
  description: string;
  imageUrl?: string | null;
  redirectUrl?: string | null;
  targetUrl?: string | null;
  budget?: number | string | null;
  startDate?: Date | string | null;
  endDate?: Date | string | Date | null;
  validUntil?: Date | string | null;
  discountPercent?: number | null;
  targetSegments?: PromotionTargetSegment[];
  status?: PromotionStatus;
  createdByRole?: string | null;
};

type UpdatePromotionInput = Partial<CreatePromotionInput> & {
  title?: string;
  description?: string;
};

type AdminPromotionFilters = {
  q?: string;
  status?: PromotionStatus | 'all';
  businessId?: string;
};

const ALLOWED_STATUSES: PromotionStatus[] = [
  'pending',
  'approved',
  'rejected',
  'active',
  'inactive',
  'archived',
  'expired',
];

function parseDateOrNull(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

function toNullableText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizePromotionStatus(value: unknown): PromotionStatus | null {
  const raw = String(value ?? '').trim().toLowerCase();
  return ALLOWED_STATUSES.includes(raw as PromotionStatus) ? (raw as PromotionStatus) : null;
}

function getVisibleStatus(promotion: Promotion, now: Date): PromotionStatus {
  if (promotion.status === 'rejected' || promotion.status === 'inactive' || promotion.status === 'archived') {
    return promotion.status;
  }

  const start = promotion.startDate ?? null;
  const end = promotion.endDate ?? promotion.validUntil ?? null;

  if (start && now.getTime() < start.getTime()) return 'approved';
  if (end && now.getTime() > end.getTime()) return 'expired';

  return promotion.status === 'pending' ? 'pending' : 'active';
}

function toPromotionLink(promotionId: string): string {
  return `/admin?tab=advertisements&promotionId=${promotionId}`;
}

function toBusinessPromotionLink(promotionId: string): string {
  return `/business/segments?promotionId=${promotionId}`;
}

export class PromotionService {
  private promotionRepository = AppDataSource.getRepository(Promotion);
  private promotionNotificationRepository = AppDataSource.getRepository(PromotionNotification);
  private customerFollowingRepository = AppDataSource.getRepository(CustomerFollowing);
  private businessRepository = AppDataSource.getRepository(Business);
  private userRepository = AppDataSource.getRepository(User);
  private sharedNotificationService = new NotificationService();

  private async resolveOwnerScope(ownerId: string): Promise<PromotionOwnerScope> {
    const businesses = await this.businessRepository.find({
      where: { ownerId },
      select: ['id', 'ownerId'],
      order: { createdAt: 'ASC' },
    });

    if (businesses.length === 0) {
      const err: Error & { status?: number } = new Error('Access denied. You do not own this business.');
      err.status = 403;
      throw err;
    }

    return {
      ownerId,
      businessIds: businesses.map((business) => business.id),
    };
  }

  private async assertBusinessOwnership(businessId: string, ownerId: string): Promise<Business> {
    const business = await this.businessRepository.findOne({
      where: { id: businessId, ownerId },
      select: ['id', 'ownerId', 'name'],
    });

    if (!business) {
      const err: Error & { status?: number } = new Error('Access denied. You do not own this business.');
      err.status = 403;
      throw err;
    }

    return business;
  }

  private async assertPromotionOwnership(promotionId: string, ownerId: string): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
    });

    if (!promotion) {
      const err: Error & { status?: number } = new Error('Promotion not found');
      err.status = 404;
      throw err;
    }

    await this.assertBusinessOwnership(promotion.businessId, ownerId);
    return promotion;
  }

  private async getBusinessForPromotion(promotion: Promotion): Promise<Business | null> {
    return this.businessRepository.findOne({
      where: { id: promotion.businessId },
      select: ['id', 'name', 'ownerId'],
    });
  }

  private async getAdminRecipients(): Promise<User[]> {
    return this.userRepository.find({
      where: { role: 'admin', isActive: true },
      select: ['id', 'email', 'name', 'role'],
    });
  }

  private async getBusinessOwnerRecipient(ownerId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id: ownerId },
      select: ['id', 'email', 'name', 'role'],
    });
  }

  private async buildPromotionPayload(promotion: Promotion): Promise<PromotionListItem> {
    const business = await this.getBusinessForPromotion(promotion);

    return {
      ...promotion,
      businessName: business?.name ?? null,
      ownerName: business?.ownerId ?? null,
    };
  }

  private getEffectiveDeadline(input: CreatePromotionInput): Date {
    const explicitValidUntil = parseDateOrNull(input.validUntil);
    if (explicitValidUntil) return explicitValidUntil;

    const endDate = parseDateOrNull(input.endDate);
    if (endDate) return endDate;

    const startDate = parseDateOrNull(input.startDate);
    if (startDate) return startDate;

    const err: Error & { status?: number } = new Error('endDate or validUntil is required');
    err.status = 400;
    throw err;
  }

  private normalizeTargetSegments(input: PromotionTargetSegment[] | undefined): PromotionTargetSegment[] {
    const allowed: PromotionTargetSegment[] = ['all', 'new', 'loyal', 'lapsed'];
    const values = Array.isArray(input) ? input : ['all'];

    const normalized = values
      .map((item) => String(item).trim())
      .filter((item): item is PromotionTargetSegment => allowed.includes(item as PromotionTargetSegment));

    return normalized.length > 0 ? normalized : ['all'];
  }

  private async createSharedNotificationsForAdmins(promotion: Promotion, businessName: string): Promise<void> {
    const admins = await this.getAdminRecipients();
    if (admins.length === 0) return;

    const message = `${businessName} бизнесээс “${promotion.title}” нэртэй шинэ зар ирлээ.`;

      await this.sharedNotificationService.createNotifications(
      admins.map((admin) => ({
        recipientId: admin.id,
        type: 'promotion_pending_approval',
        title: 'Шинэ зар сурталчилгаа ирлээ',
        message,
        link: toPromotionLink(promotion.id),
        businessId: promotion.businessId,
        promotionId: promotion.id,
        eventKey: `promotion_pending:${promotion.id}:${admin.id}`,
      }))
    );
  }

  private async createSharedNotificationForOwner(
    promotion: Promotion,
    ownerId: string,
    type: 'promotion_approved' | 'promotion_rejected',
    title: string,
    message: string
  ): Promise<void> {
      await this.sharedNotificationService.createNotification({
        recipientId: ownerId,
        type,
        title,
        message,
        link: toBusinessPromotionLink(promotion.id),
        businessId: promotion.businessId,
        promotionId: promotion.id,
        eventKey: `${type}:${promotion.id}:${ownerId}`,
      });
  }

  private async notifyFollowersAboutPromotion(promotion: Promotion): Promise<void> {
    const business = await this.getBusinessForPromotion(promotion);
    if (!business) return;

    const followers = (await this.customerFollowingRepository
      .createQueryBuilder('f')
      .select('f.customerId', 'customerId')
      .where('f.businessId = :businessId', { businessId: promotion.businessId })
      .getRawMany()) as Array<{ customerId: string }>;

    const recipientIds = Array.from(
      new Set(
        followers
          .map((row) => row.customerId)
          .filter((customerId) => customerId !== business.ownerId)
      )
    );

    if (recipientIds.length === 0) return;

    const message = `${business.name} шинэ урамшуулал зарлалаа: ${promotion.title}`;

    await this.sharedNotificationService.createNotifications(
      recipientIds.map((customerId) => ({
        recipientId: customerId,
        type: 'new_promotion_from_followed_business',
        title: 'Таны дагасан байгууллагаас шинэ урамшуулал',
        message,
        link: `/businesses/${business.id}`,
        businessId: business.id,
        promotionId: promotion.id,
        eventKey: `followed_business_promotion:${promotion.id}:${customerId}`,
      }))
    );
  }

  private buildCreateEntity(input: CreatePromotionInput, ownerId: string, businessId: string): Promotion {
    const now = new Date();
    const deadline = this.getEffectiveDeadline(input);
    const targetSegments = this.normalizeTargetSegments(input.targetSegments);
    const status = normalizePromotionStatus(input.status) ?? 'pending';

    const promotion = this.promotionRepository.create({
      businessId,
      serviceId: input.serviceId ?? null,
      ownerId,
      createdBy: ownerId,
      createdByRole: input.createdByRole ?? null,
      title: input.title.trim(),
      description: input.description.trim(),
      imageUrl: input.imageUrl ?? null,
      redirectUrl: input.redirectUrl ?? input.targetUrl ?? null,
      targetUrl: input.targetUrl ?? input.redirectUrl ?? null,
      discountPercent: input.discountPercent ?? null,
      budget: toNullableNumber(input.budget)?.toFixed(2) ?? null,
      startDate: parseDateOrNull(input.startDate) ?? null,
      endDate: parseDateOrNull(input.endDate) ?? null,
      validUntil: deadline,
      targetSegments,
      status: status === 'active' ? 'pending' : status,
      approvedBy: null,
      approvedAt: null,
      rejectedBy: null,
      rejectedAt: null,
      rejectionReason: null,
      reviewedBy: null,
      views: 0,
      clicks: 0,
      reachCount: 0,
    });

    // Ensure the persisted entity always starts pending unless admin explicitly flips it later.
    if (promotion.status !== 'pending') {
      promotion.status = 'pending';
    }

    return promotion;
  }

  async listBusinessPromotions(actorOwnerId: string, businessId: string): Promise<Promotion[]> {
    await this.assertBusinessOwnership(businessId, actorOwnerId);

    return this.promotionRepository.find({
      where: { businessId },
      order: { createdAt: 'DESC' },
    });
  }

  async listMyPromotions(actorOwnerId: string): Promise<Promotion[]> {
    const scope = await this.resolveOwnerScope(actorOwnerId);

    return this.promotionRepository.find({
      where: { businessId: In(scope.businessIds) },
      order: { createdAt: 'DESC' },
    });
  }

  async getPublicPromotions(businessId: string): Promise<Promotion[]> {
    const now = new Date();

    const promotions = await this.promotionRepository.find({
      where: { businessId },
      order: { createdAt: 'DESC' },
    });

    return promotions.filter((promotion) => {
      const visibleStatus = getVisibleStatus(promotion, now);
      if (visibleStatus !== 'approved' && visibleStatus !== 'active') return false;

      const start = promotion.startDate ?? null;
      const end = promotion.endDate ?? promotion.validUntil ?? null;

      if (start && now.getTime() < start.getTime()) return false;
      if (end && now.getTime() > end.getTime()) return false;

      return true;
    });
  }

  async createPromotion(actorOwnerId: string, input: CreatePromotionInput): Promise<Promotion> {
    await this.assertBusinessOwnership(input.businessId, actorOwnerId);

    const business = await this.businessRepository.findOne({
      where: { id: input.businessId },
      select: ['id', 'name', 'ownerId'],
    });

    if (!business) {
      const err: Error & { status?: number } = new Error('Business not found');
      err.status = 404;
      throw err;
    }

    const promotion = this.buildCreateEntity(input, actorOwnerId, input.businessId);
    const saved = await this.promotionRepository.save(promotion);

    await this.createSharedNotificationsForAdmins(saved, business.name);
    return saved;
  }

  async updatePromotion(actorOwnerId: string, promotionId: string, input: UpdatePromotionInput): Promise<Promotion> {
    const promotion = await this.assertPromotionOwnership(promotionId, actorOwnerId);

    const nextDeadline = input.validUntil ? parseDateOrNull(input.validUntil) : null;
    const startDate = input.startDate !== undefined ? parseDateOrNull(input.startDate) : promotion.startDate ?? null;
    const endDate = input.endDate !== undefined ? parseDateOrNull(input.endDate) : promotion.endDate ?? null;

    if (input.title !== undefined) promotion.title = input.title.trim();
    if (input.description !== undefined) promotion.description = input.description.trim();
    if (input.imageUrl !== undefined) promotion.imageUrl = input.imageUrl ?? null;
    if (input.redirectUrl !== undefined) promotion.redirectUrl = input.redirectUrl ?? null;
    if (input.targetUrl !== undefined) promotion.targetUrl = input.targetUrl ?? null;
    if (input.discountPercent !== undefined) promotion.discountPercent = input.discountPercent ?? null;
    if (input.budget !== undefined) promotion.budget = toNullableNumber(input.budget)?.toFixed(2) ?? null;
    if (input.serviceId !== undefined) promotion.serviceId = input.serviceId ?? null;
    if (input.createdByRole !== undefined) promotion.createdByRole = input.createdByRole ?? null;
    if (input.targetSegments !== undefined) promotion.targetSegments = this.normalizeTargetSegments(input.targetSegments);

    promotion.startDate = startDate;
    promotion.endDate = endDate;
    promotion.validUntil = nextDeadline ?? endDate ?? promotion.validUntil;
    promotion.status = 'pending';
    promotion.approvedAt = null;
    promotion.approvedBy = null;
    promotion.rejectedAt = null;
    promotion.rejectedBy = null;
    promotion.rejectionReason = null;
    promotion.reviewedBy = null;

    const saved = await this.promotionRepository.save(promotion);
    const business = await this.getBusinessForPromotion(saved);

    if (business) {
      await this.createSharedNotificationsForAdmins(saved, business.name);
    }

    return saved;
  }

  async deletePromotion(actorOwnerId: string, promotionId: string): Promise<void> {
    const promotion = await this.assertPromotionOwnership(promotionId, actorOwnerId);

    await this.promotionNotificationRepository.delete({ promotionId: promotion.id });
    await this.promotionRepository.delete({ id: promotion.id });
  }

  async adminListPromotions(filters?: AdminPromotionFilters): Promise<PromotionListItem[]> {
    const qb = this.promotionRepository
      .createQueryBuilder('promotion')
      .orderBy('promotion.createdAt', 'DESC');

    if (filters?.status && filters.status !== 'all') {
      qb.andWhere('promotion.status = :status', { status: filters.status });
    }

    if (filters?.businessId) {
      qb.andWhere('promotion.businessId = :businessId', { businessId: filters.businessId });
    }

    if (filters?.q) {
      const search = `%${filters.q.trim()}%`;
      qb.andWhere('(promotion.title ILIKE :search OR promotion.description ILIKE :search)', { search });
    }

    const promotions = await qb.getMany();

    const businessIds = Array.from(new Set(promotions.map((promotion) => promotion.businessId)));
    const businesses = businessIds.length
      ? await this.businessRepository.find({
          where: { id: In(businessIds) },
          select: ['id', 'name', 'ownerId'],
        })
      : [];

    const businessMap = new Map(businesses.map((business) => [business.id, business]));
    const owners = Array.from(new Set(businesses.map((business) => business.ownerId)));
    const users = owners.length
      ? await this.userRepository.find({
          where: { id: In(owners) },
          select: ['id', 'name', 'email', 'role'],
        })
      : [];

    const userMap = new Map(users.map((user) => [user.id, user]));

    return promotions.map((promotion) => {
      const business = businessMap.get(promotion.businessId);
      const owner = business ? userMap.get(business.ownerId) : undefined;

      return {
        ...promotion,
        businessName: business?.name ?? null,
        ownerName: owner?.name ?? null,
        targetLink: promotion.targetLink,
        rejectReason: promotion.rejectReason,
      };
    });
  }

  async adminCreatePromotion(input: CreatePromotionInput, adminId: string): Promise<Promotion> {
    const business = await this.businessRepository.findOne({
      where: { id: input.businessId },
      select: ['id', 'name', 'ownerId'],
    });

    if (!business) {
      const err: Error & { status?: number } = new Error('Business not found');
      err.status = 404;
      throw err;
    }

    const promotion = this.buildCreateEntity(
      {
        ...input,
        createdByRole: 'admin',
        status: 'pending',
      },
      adminId,
      input.businessId
    );

    promotion.createdByRole = 'admin';
    const saved = await this.promotionRepository.save(promotion);
    await this.createSharedNotificationsForAdmins(saved, business.name);
    return saved;
  }

  async approvePromotion(adminId: string, promotionId: string): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({ where: { id: promotionId } });
    if (!promotion) {
      const err: Error & { status?: number } = new Error('Promotion not found');
      err.status = 404;
      throw err;
    }

    const business = await this.getBusinessForPromotion(promotion);
    const now = new Date();

    promotion.status = now.getTime() >= (promotion.startDate?.getTime() ?? 0) && now.getTime() <= (promotion.endDate?.getTime() ?? promotion.validUntil.getTime())
      ? 'active'
      : 'approved';
    promotion.approvedBy = adminId;
    promotion.approvedAt = now;
    promotion.reviewedBy = adminId;
    promotion.rejectedBy = null;
    promotion.rejectedAt = null;
    promotion.rejectionReason = null;

    const saved = await this.promotionRepository.save(promotion);

    const ownerId = business?.ownerId ?? promotion.ownerId ?? null;
    const owner = ownerId ? await this.getBusinessOwnerRecipient(ownerId) : null;

    if (ownerId && owner) {
      await this.createSharedNotificationForOwner(
        saved,
        ownerId,
        'promotion_approved',
        `Таны зар сурталчилгаа зөвшөөрөгдлөө: ${saved.title}`,
        `Таны зар сурталчилгаа зөвшөөрөгдлөө: ${saved.title}`
      );
    }

    return saved;
  }

  async rejectPromotion(adminId: string, promotionId: string, rejectionReason?: string | null): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({ where: { id: promotionId } });
    if (!promotion) {
      const err: Error & { status?: number } = new Error('Promotion not found');
      err.status = 404;
      throw err;
    }

    const business = await this.getBusinessForPromotion(promotion);

    promotion.status = 'rejected';
    promotion.rejectedBy = adminId;
    promotion.rejectedAt = new Date();
    promotion.reviewedBy = adminId;
    promotion.rejectionReason = rejectionReason?.trim() || null;

    const saved = await this.promotionRepository.save(promotion);

    const ownerId = business?.ownerId ?? promotion.ownerId ?? null;
    if (ownerId) {
      await this.createSharedNotificationForOwner(
        saved,
        ownerId,
        'promotion_rejected',
        `Таны зар сурталчилгаа татгалзагдлаа: ${saved.title}`,
        `Таны зар сурталчилгаа татгалзагдлаа: ${saved.title}${saved.rejectionReason ? `\nШалтгаан: ${saved.rejectionReason}` : ''}`
      );
    }

    return saved;
  }

  async adminUpdatePromotion(promotionId: string, input: UpdatePromotionInput): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({ where: { id: promotionId } });
    if (!promotion) {
      const err: Error & { status?: number } = new Error('Promotion not found');
      err.status = 404;
      throw err;
    }

    if (input.title !== undefined) promotion.title = input.title.trim();
    if (input.description !== undefined) promotion.description = input.description.trim();
    if (input.imageUrl !== undefined) promotion.imageUrl = input.imageUrl ?? null;
    if (input.redirectUrl !== undefined) promotion.redirectUrl = input.redirectUrl ?? null;
    if (input.targetUrl !== undefined) promotion.targetUrl = input.targetUrl ?? null;
    if (input.discountPercent !== undefined) promotion.discountPercent = input.discountPercent ?? null;
    if (input.budget !== undefined) promotion.budget = toNullableNumber(input.budget)?.toFixed(2) ?? null;
    if (input.serviceId !== undefined) promotion.serviceId = input.serviceId ?? null;
    if (input.status !== undefined) promotion.status = input.status;
    if (input.startDate !== undefined) promotion.startDate = parseDateOrNull(input.startDate);
    if (input.endDate !== undefined) promotion.endDate = parseDateOrNull(input.endDate);
    if (input.validUntil !== undefined) {
      const deadline = parseDateOrNull(input.validUntil);
      if (deadline) promotion.validUntil = deadline;
    }
    if (input.targetSegments !== undefined) promotion.targetSegments = this.normalizeTargetSegments(input.targetSegments);

    return this.promotionRepository.save(promotion);
  }

  async adminDeletePromotion(promotionId: string): Promise<void> {
    await this.promotionNotificationRepository.delete({ promotionId });
    await this.promotionRepository.delete({ id: promotionId });
  }

  async listCustomerPromotionNotifications(customerId: string): Promise<{ notifications: PromotionNotification[]; unreadCount: number }> {
    const notifications = await this.promotionNotificationRepository.find({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });

    const unreadCount = notifications.filter((notification) => !notification.isRead).length;
    return { notifications, unreadCount };
  }

  async markCustomerPromotionNotificationAsRead(customerId: string, notificationId: string): Promise<void> {
    await this.promotionNotificationRepository.update(
      { id: notificationId, customerId, isRead: false },
      { isRead: true }
    );
  }

  async markAllCustomerPromotionNotificationsAsRead(customerId: string): Promise<number> {
    const result = await this.promotionNotificationRepository.update(
      { customerId, isRead: false },
      { isRead: true }
    );

    return result.affected ?? 0;
  }

  async markNotificationAsRead(customerId: string, notificationId: string): Promise<void> {
    await this.markCustomerPromotionNotificationAsRead(customerId, notificationId);
  }

  async getMyNotifications(customerId: string): Promise<{ notifications: PromotionNotification[]; unreadCount: number }> {
    return this.listCustomerPromotionNotifications(customerId);
  }

  async markAllNotificationsAsRead(customerId: string): Promise<number> {
    return this.markAllCustomerPromotionNotificationsAsRead(customerId);
  }

  async maybeRefreshPublicVisibility(promotionId: string): Promise<Promotion | null> {
    const promotion = await this.promotionRepository.findOne({ where: { id: promotionId } });
    if (!promotion) return null;

    const now = new Date();
    const visibleStatus = getVisibleStatus(promotion, now);

    if (visibleStatus === 'active' && promotion.status !== 'active') {
      promotion.status = 'active';
      return this.promotionRepository.save(promotion);
    }

    return promotion;
  }
}
