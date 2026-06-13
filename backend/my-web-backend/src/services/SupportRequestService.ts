import { AppDataSource } from '../../data-source';
import { Business } from '../entities/Business';
import { Location } from '../entities/Location';
import { SupportRequest, SupportRequestCategory, SupportRequestPriority, SupportRequestStatus, SupportRequestType, SupportRequestUserRole } from '../entities/SupportRequest';
import { User } from '../entities/User';
import { NotificationService } from './NotificationService';

export type SupportRequestListFilter = {
  status?: SupportRequestStatus | 'all';
  category?: SupportRequestCategory | 'all';
  role?: SupportRequestUserRole | 'all';
  search?: string;
  unread?: boolean;
};

export type CreateSupportRequestInput = {
  userId: string;
  userRole: SupportRequestUserRole;
  userName: string;
  userEmail: string;
  requestType?: SupportRequestType;
  category?: SupportRequestCategory;
  subject?: string | null;
  message: string;
  priority?: SupportRequestPriority;
  businessName?: string | null;
  businessCategory?: string | null;
  suggestedCategory?: string | null;
  phone?: string | null;
  businessEmail?: string | null;
  address?: string | null;
  description?: string | null;
};

export type CreateBusinessUpgradeRequestInput = Omit<CreateSupportRequestInput, 'requestType' | 'category'> & {
  category?: SupportRequestCategory;
};

export type AdminReplySupportRequestInput = {
  adminId: string;
  adminName: string;
  reply: string;
  status?: SupportRequestStatus;
};

export type BusinessUpgradeActionInput = {
  adminId: string;
  adminName: string;
  adminReply?: string | null;
};

export type SupportRequestDto = {
  id: string;
  userId: string;
  userRole: SupportRequestUserRole;
  requestType: SupportRequestType;
  userName: string;
  userEmail: string;
  businessName?: string | null;
  businessCategory?: string | null;
  suggestedCategory?: string | null;
  phone?: string | null;
  businessEmail?: string | null;
  address?: string | null;
  description?: string | null;
  category: SupportRequestCategory;
  subject?: string | null;
  message: string;
  status: SupportRequestStatus;
  priority: SupportRequestPriority;
  adminReply?: string | null;
  adminId?: string | null;
  repliedAt?: Date | null;
  isReadByAdmin: boolean;
  isReadByUser: boolean;
  createdAt: Date;
  updatedAt: Date;
  user?: {
    id: string;
    email: string;
    name: string;
    role: SupportRequestUserRole;
  };
  admin?: {
    id: string;
    email: string;
    name: string;
    role: SupportRequestUserRole;
  } | null;
};

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toNullableText(value: unknown): string | null {
  const text = toText(value);
  return text.length > 0 ? text : null;
}

function mapSupportRequest(entity: SupportRequest): SupportRequestDto {
  return {
    id: entity.id,
    userId: entity.userId,
    userRole: entity.userRole,
    requestType: entity.requestType,
    userName: entity.userName,
    userEmail: entity.userEmail,
    businessName: entity.businessName ?? null,
    businessCategory: entity.businessCategory ?? null,
    suggestedCategory: entity.suggestedCategory ?? null,
    phone: entity.phone ?? null,
    businessEmail: entity.businessEmail ?? null,
    address: entity.address ?? null,
    description: entity.description ?? null,
    category: entity.category,
    subject: entity.subject ?? null,
    message: entity.message,
    status: entity.status,
    priority: entity.priority,
    adminReply: entity.adminReply ?? null,
    adminId: entity.adminId ?? null,
    repliedAt: entity.repliedAt ?? null,
    isReadByAdmin: entity.isReadByAdmin,
    isReadByUser: entity.isReadByUser,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
    user: entity.user
      ? {
          id: entity.user.id,
          email: entity.user.email,
          name: entity.user.name,
          role: entity.user.role,
        }
      : undefined,
    admin: entity.admin
      ? {
          id: entity.admin.id,
          email: entity.admin.email,
          name: entity.admin.name,
          role: entity.admin.role,
        }
      : null,
  };
}

function buildUnreadConditions(filter: SupportRequestListFilter) {
  const conditions: Array<Record<string, unknown>> = [];
  if (filter.unread === true) {
    conditions.push({ isReadByAdmin: false });
  }
  return conditions;
}

export class SupportRequestService {
  private notificationService = new NotificationService();

  private get supportRepository() {
    return AppDataSource.getRepository(SupportRequest);
  }

  private get userRepository() {
    return AppDataSource.getRepository(User);
  }

  private normalizeCategory(category: unknown): SupportRequestCategory {
    const value = toText(category).toLowerCase();
    const allowed: SupportRequestCategory[] = ['general', 'booking', 'business', 'payment', 'technical', 'advertisement', 'other'];
    return allowed.includes(value as SupportRequestCategory) ? (value as SupportRequestCategory) : 'general';
  }

  private normalizeRequestType(requestType: unknown): SupportRequestType {
    const value = toText(requestType).toLowerCase();
    return value === 'business_upgrade' ? 'business_upgrade' : 'support';
  }

  private normalizePriority(priority: unknown): SupportRequestPriority {
    const value = toText(priority).toLowerCase();
    const allowed: SupportRequestPriority[] = ['low', 'normal', 'high'];
    return allowed.includes(value as SupportRequestPriority) ? (value as SupportRequestPriority) : 'normal';
  }

  private normalizeStatus(status: unknown): SupportRequestStatus | null {
    const value = toText(status).toLowerCase();
    const allowed: SupportRequestStatus[] = ['open', 'pending', 'answered', 'resolved', 'closed', 'approved', 'rejected'];
    return allowed.includes(value as SupportRequestStatus) ? (value as SupportRequestStatus) : null;
  }

  async createRequest(input: CreateSupportRequestInput): Promise<SupportRequestDto> {
    const message = toText(input.message);
    if (!message) {
      throw new Error('Хүсэлтээ бичнэ үү.');
    }

    if (message.length < 10) {
      throw new Error('Хүсэлтээ илүү дэлгэрэнгүй бичнэ үү.');
    }

    if (message.length > 1000) {
      throw new Error('Хүсэлт 1000 тэмдэгтээс их байж болохгүй.');
    }

    const requestType = this.normalizeRequestType(input.requestType);
    const category = requestType === 'business_upgrade' ? 'business' : this.normalizeCategory(input.category);
    const subject = requestType === 'business_upgrade' ? 'Бизнес эрхлэгч болох хүсэлт' : toNullableText(input.subject);
    const status: SupportRequestStatus = requestType === 'business_upgrade' ? 'pending' : 'open';

    const entity = this.supportRepository.create({
      userId: input.userId,
      userRole: input.userRole,
      requestType,
      userName: toText(input.userName),
      userEmail: toText(input.userEmail),
      businessName: requestType === 'business_upgrade' ? toNullableText(input.businessName) : null,
      businessCategory: requestType === 'business_upgrade' ? toNullableText(input.businessCategory) : null,
      suggestedCategory: requestType === 'business_upgrade' ? toNullableText(input.suggestedCategory) : null,
      phone: requestType === 'business_upgrade' ? toNullableText(input.phone) : null,
      businessEmail: requestType === 'business_upgrade' ? toNullableText(input.businessEmail) : null,
      address: requestType === 'business_upgrade' ? toNullableText(input.address) : null,
      description: requestType === 'business_upgrade' ? toNullableText(input.description) : null,
      category,
      subject,
      message,
      status,
      priority: this.normalizePriority(input.priority),
      adminReply: null,
      adminId: null,
      reviewedBy: null,
      reviewedAt: null,
      repliedAt: null,
      isReadByAdmin: false,
      isReadByUser: false,
    });

    if (!entity.userName || !entity.userEmail) {
      throw new Error('Хэрэглэгчийн мэдээлэл дутуу байна.');
    }

    if (requestType === 'business_upgrade') {
      if (entity.userRole !== 'user') {
        throw new Error('Та аль хэдийн бизнес эрхтэй байна.');
      }

      const existingPending = await this.supportRepository.findOne({
        where: {
          userId: input.userId,
          requestType: 'business_upgrade',
          status: 'pending',
        },
      });

      if (existingPending) {
        throw new Error('Таны хүсэлт хүлээгдэж байна.');
      }

      if (!entity.businessName || !entity.businessCategory || !entity.phone || !entity.businessEmail || !entity.address || !entity.description) {
        throw new Error('Бизнесийн мэдээлэл дутуу байна.');
      }

      if (entity.message.length < 10) {
        throw new Error('Мессеж дутуу байна.');
      }
    }

    const saved = await this.supportRepository.save(entity);
    const adminUsers = await this.userRepository.find({
      where: { role: 'admin' },
      select: ['id', 'name', 'email', 'role'],
    });

    await this.notificationService.createNotifications(
      adminUsers.map((admin) => ({
        recipientId: admin.id,
        type: 'support_request_created',
        title: requestType === 'business_upgrade' ? 'Бизнес эрхлэгч болох хүсэлт ирлээ' : 'Шинэ санал хүсэлт ирлээ',
        message:
          requestType === 'business_upgrade'
            ? `${saved.userName} бизнес эрхлэгч болох хүсэлт илгээлээ.`
            : `${saved.userName} шинэ хүсэлт илгээлээ.`,
        link: '/admin/support',
        actorId: saved.userId,
        eventKey: `support_request_created:${saved.id}:${admin.id}`,
      }))
    );

    const reloaded = await this.supportRepository.findOne({
      where: { id: saved.id },
      relations: ['user', 'admin', 'reviewer'],
    });

    if (!reloaded) {
      return mapSupportRequest(saved);
    }

    return mapSupportRequest(reloaded);
  }

  async createBusinessUpgradeRequest(input: CreateBusinessUpgradeRequestInput): Promise<SupportRequestDto> {
    return this.createRequest({
      ...input,
      requestType: 'business_upgrade',
      category: 'business',
      subject: 'Бизнес эрхлэгч болох хүсэлт',
      priority: input.priority ?? 'normal',
    });
  }

  async listMyRequests(userId: string): Promise<SupportRequestDto[]> {
    const rows = await this.supportRepository.find({
      where: { userId },
      relations: ['user', 'admin'],
      order: { createdAt: 'DESC' },
    });

    return rows.map(mapSupportRequest);
  }

  async getMyRequestById(userId: string, requestId: string): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId, userId },
      relations: ['user', 'admin'],
    });

    if (!request) return null;
    return mapSupportRequest(request);
  }

  async markUserRead(userId: string, requestId: string): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId, userId },
      relations: ['user', 'admin'],
    });

    if (!request) return null;

    request.isReadByUser = true;
    const saved = await this.supportRepository.save(request);
    return mapSupportRequest(saved);
  }

  async listAdminRequests(filter: SupportRequestListFilter): Promise<SupportRequestDto[]> {
    const qb = this.supportRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.user', 'user')
      .leftJoinAndSelect('request.admin', 'admin')
      .leftJoinAndSelect('request.reviewer', 'reviewer')
      .orderBy('request.createdAt', 'DESC');

    if (filter.status && filter.status !== 'all') {
      qb.andWhere('request.status = :status', { status: filter.status });
    }

    if (filter.category && filter.category !== 'all') {
      qb.andWhere('request.category = :category', { category: filter.category });
    }

    if (filter.role && filter.role !== 'all') {
      qb.andWhere('request.userRole = :role', { role: filter.role });
    }

    if ((filter as { requestType?: SupportRequestType | 'all' }).requestType && (filter as { requestType?: SupportRequestType | 'all' }).requestType !== 'all') {
      qb.andWhere('request.requestType = :requestType', { requestType: (filter as { requestType?: SupportRequestType | 'all' }).requestType });
    }

    if (filter.search) {
      const search = `%${toText(filter.search)}%`;
      qb.andWhere(
        '(request.userName ILIKE :search OR request.userEmail ILIKE :search OR request.message ILIKE :search OR COALESCE(request.subject, \'\') ILIKE :search)',
        { search }
      );
    }

    if (filter.unread === true) {
      qb.andWhere('request.isReadByAdmin = false');
    }

    const rows = await qb.getMany();
    return rows.map(mapSupportRequest);
  }

  async getAdminRequestById(requestId: string): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId },
      relations: ['user', 'admin', 'reviewer'],
    });

    if (!request) return null;
    return mapSupportRequest(request);
  }

  async markAdminRead(requestId: string): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId },
      relations: ['user', 'admin'],
    });

    if (!request) return null;

    request.isReadByAdmin = true;
    const saved = await this.supportRepository.save(request);
    return mapSupportRequest(saved);
  }

  async replyToRequest(requestId: string, input: AdminReplySupportRequestInput): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId },
      relations: ['user', 'admin'],
    });

    if (!request) return null;

    const reply = toText(input.reply);
    if (!reply) {
      throw new Error('Хариу бичнэ үү.');
    }

    request.adminReply = reply;
    request.status = input.status ?? 'answered';
    request.adminId = input.adminId;
    request.reviewedBy = input.adminId;
    request.reviewedAt = new Date();
    request.repliedAt = new Date();
    request.isReadByAdmin = true;
    request.isReadByUser = false;

    const saved = await this.supportRepository.save(request);

    await this.notificationService.createNotification({
      recipientId: saved.userId,
      type: 'support_request_answered',
      title: 'Таны хүсэлтэд хариу ирлээ',
      message: 'Админ таны илгээсэн хүсэлтэд хариу бичлээ.',
      link: '/help',
      actorId: input.adminId,
      eventKey: `support_request_answered:${saved.id}:${saved.userId}`,
    });

    return mapSupportRequest(saved);
  }

  async approveBusinessUpgrade(requestId: string, input: BusinessUpgradeActionInput): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId },
      relations: ['user', 'admin', 'reviewer'],
    });

    if (!request) return null;
    if (request.requestType !== 'business_upgrade') {
      throw new Error('Энэ хүсэлт бизнес эрхлэгч болох төрөл биш байна.');
    }

    if (request.status === 'approved' || request.status === 'rejected') {
      throw new Error('Хүсэлт аль хэдийн шийдэгдсэн байна.');
    }

    const user = await this.userRepository.findOne({
      where: { id: request.userId },
      select: ['id', 'role', 'email', 'name'],
    });

    if (!user) {
      throw new Error('Хэрэглэгч олдсонгүй.');
    }

    const result = await AppDataSource.transaction(async (manager) => {
      const now = new Date();

      request.status = 'approved';
      request.adminReply = input.adminReply?.trim() || 'Таны бизнес эрхлэгч болох хүсэлт зөвшөөрөгдлөө.';
      request.adminId = input.adminId;
      request.reviewedBy = input.adminId;
      request.reviewedAt = now;
      request.repliedAt = now;
      request.isReadByAdmin = true;
      request.isReadByUser = false;

      const savedRequest = await manager.save(SupportRequest, request);

      const lockedUser = await manager.findOne(User, {
        where: { id: user.id },
        select: ['id', 'role', 'email', 'name'],
      });

      if (!lockedUser) {
        throw new Error('Хэрэглэгч олдсонгүй.');
      }

      if (lockedUser.role !== 'businessman') {
        lockedUser.role = 'businessman';
        await manager.save(User, lockedUser);
      }

      const existingBusiness = await manager.findOne(Business, {
        where: { ownerId: lockedUser.id },
        relations: ['location'],
      });

      let business = existingBusiness ?? null;

      if (!business) {
        const businessName = request.businessName?.trim() || request.userName?.trim() || lockedUser.name;
        const address = request.address?.trim() || '';
        const city = 'Ulaanbaatar';

        if (businessName && address) {
          const location = manager.create(Location, {
            name: businessName,
            address,
            city,
            latitude: null,
            longitude: null,
            ownerId: lockedUser.id,
          });

          const savedLocation = await manager.save(Location, location);

          business = await manager.save(
            Business,
            manager.create(Business, {
              ownerId: lockedUser.id,
              name: businessName,
              description: request.description?.trim() || null,
              category: request.businessCategory?.trim() || request.suggestedCategory?.trim() || null,
              address,
              city,
              latitude: null,
              longitude: null,
              phone: request.phone?.trim() || null,
              status: 'active',
              employeesCount: null,
              googleMapsUrl: null,
              imageUrl: null,
              locationId: savedLocation.id,
            })
          );
        }
      }

      return {
        request: savedRequest,
        business,
      };
    });

    await this.notificationService.createNotification({
      recipientId: result.request.userId,
      type: 'support_request_answered',
      title: 'Бизнес эрхлэгч болох хүсэлт зөвшөөрөгдлөө',
      message: result.business
        ? 'Таны бизнесийн бүртгэл үүсгэгдлээ. Одоо бизнес самбараа ашиглах боломжтой.'
        : 'Таны хүсэлт зөвшөөрөгдсөн тул эрх шинэчлэгдлээ. Бизнесийн мэдээллээ бүртгэнэ үү.',
      link: result.business ? '/business' : '/business/create',
      actorId: input.adminId,
      businessId: result.business?.id ?? null,
      eventKey: `support_request_business_upgrade_approved:${result.request.id}:${result.request.userId}`,
    });

    return mapSupportRequest(result.request);
  }

  async rejectBusinessUpgrade(requestId: string, input: BusinessUpgradeActionInput): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId },
      relations: ['user', 'admin', 'reviewer'],
    });

    if (!request) return null;
    if (request.requestType !== 'business_upgrade') {
      throw new Error('Энэ хүсэлт бизнес эрхлэгч болох төрөл биш байна.');
    }

    if (request.status === 'approved' || request.status === 'rejected') {
      throw new Error('Хүсэлт аль хэдийн шийдэгдсэн байна.');
    }

    request.status = 'rejected';
    request.adminReply = input.adminReply?.trim() || 'Таны бизнес эрхлэгч болох хүсэлт татгалзагдлаа.';
    request.adminId = input.adminId;
    request.reviewedBy = input.adminId;
    request.reviewedAt = new Date();
    request.repliedAt = new Date();
    request.isReadByAdmin = true;
    request.isReadByUser = false;

    const saved = await this.supportRepository.save(request);

    await this.notificationService.createNotification({
      recipientId: saved.userId,
      type: 'support_request_answered',
      title: 'Бизнес эрхлэгч болох хүсэлт татгалзагдлаа',
      message: 'Админ таны хүсэлтийг татгалзсан байна.',
      link: '/profile',
      actorId: input.adminId,
      eventKey: `support_request_business_upgrade_rejected:${saved.id}:${saved.userId}`,
    });

    return mapSupportRequest(saved);
  }

  async updateStatus(requestId: string, status: SupportRequestStatus): Promise<SupportRequestDto | null> {
    const request = await this.supportRepository.findOne({
      where: { id: requestId },
      relations: ['user', 'admin', 'reviewer'],
    });

    if (!request) return null;

    request.status = status;
    if (status === 'resolved' || status === 'closed' || status === 'approved' || status === 'rejected') {
      request.isReadByUser = false;
    }

    const saved = await this.supportRepository.save(request);
    return mapSupportRequest(saved);
  }

  async deleteRequest(requestId: string): Promise<boolean> {
    const result = await this.supportRepository.delete({ id: requestId });
    return (result.affected ?? 0) > 0;
  }
}
