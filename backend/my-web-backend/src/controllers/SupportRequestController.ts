import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { SupportRequest, SupportRequestCategory, SupportRequestPriority, SupportRequestStatus, SupportRequestType } from '../entities/SupportRequest';
import { User } from '../entities/User';
import { SupportRequestService } from '../services/SupportRequestService';

type Actor = {
  id?: string;
  email?: string;
  name?: string;
  role?: 'user' | 'businessman' | 'admin';
};

function getActor(req: Request): Actor {
  return ((req as any).user ?? {}) as Actor;
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toCategory(value: unknown): SupportRequestCategory {
  const raw = toText(value).toLowerCase();
  const allowed: SupportRequestCategory[] = ['general', 'booking', 'business', 'payment', 'technical', 'advertisement', 'other'];
  return allowed.includes(raw as SupportRequestCategory) ? (raw as SupportRequestCategory) : 'general';
}

function toAdminCategoryFilter(value: unknown): SupportRequestCategory | 'all' {
  const raw = toText(value).toLowerCase();
  if (!raw || raw === 'all') return 'all';
  const allowed: SupportRequestCategory[] = ['general', 'booking', 'business', 'payment', 'technical', 'advertisement', 'other'];
  return allowed.includes(raw as SupportRequestCategory) ? (raw as SupportRequestCategory) : 'all';
}

function toPriority(value: unknown): SupportRequestPriority {
  const raw = toText(value).toLowerCase();
  const allowed: SupportRequestPriority[] = ['low', 'normal', 'high'];
  return allowed.includes(raw as SupportRequestPriority) ? (raw as SupportRequestPriority) : 'normal';
}

function toStatus(value: unknown): SupportRequestStatus | null {
  const raw = toText(value).toLowerCase();
  const allowed: SupportRequestStatus[] = ['open', 'pending', 'answered', 'resolved', 'closed', 'approved', 'rejected'];
  return allowed.includes(raw as SupportRequestStatus) ? (raw as SupportRequestStatus) : null;
}

function toRoleFilter(value: unknown): 'user' | 'businessman' | 'admin' | 'all' {
  const raw = toText(value).toLowerCase();
  const allowed: Array<'user' | 'businessman' | 'admin' | 'all'> = ['user', 'businessman', 'admin', 'all'];
  return allowed.includes(raw as 'user' | 'businessman' | 'admin' | 'all')
    ? (raw as 'user' | 'businessman' | 'admin' | 'all')
    : 'all';
}

function toRequestTypeFilter(value: unknown): SupportRequestType | 'all' {
  const raw = toText(value).toLowerCase();
  if (!raw || raw === 'all') return 'all';
  return raw === 'business_upgrade' ? 'business_upgrade' : 'support';
}

export class SupportRequestController {
  private service = new SupportRequestService();

  private get userRepository() {
    return AppDataSource.getRepository(User);
  }

  private async getCurrentUser(actor: Actor): Promise<User | null> {
    if (!actor.id) return null;

    const user = await this.userRepository.findOne({
      where: { id: actor.id },
      select: ['id', 'email', 'name', 'role'],
    });

    return user ?? null;
  }

  async submitRequest(req: Request, res: Response) {
    try {
      const body = req.body as Record<string, unknown>;
      const requestType = toText(body.requestType) === 'business_upgrade' ? 'business_upgrade' : 'support';

      if (requestType === 'business_upgrade') {
        return this.createBusinessUpgradeRequest(req, res);
      }

      const actor = getActor(req);

      if (!actor.id) {
        return res.status(401).json({
          success: false,
          message: 'Нэвтрэх шаардлагатай.',
        });
      }

      if (!actor.role || !['user', 'businessman', 'admin'].includes(actor.role)) {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const user = await this.getCurrentUser(actor);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Хэрэглэгч олдсонгүй.',
        });
      }

      const message = toText(body.message);
      const category = toCategory(body.category);
      const priority = toPriority(body.priority);
      const subject = toText(body.subject);

      const request = await this.service.createRequest({
        userId: user.id,
        userRole: user.role,
        requestType: 'support',
        userName: user.name,
        userEmail: user.email,
        category,
        subject: subject.length > 0 ? subject : null,
        message,
        priority,
        businessName: null,
        businessCategory: null,
        phone: null,
        businessEmail: null,
        address: null,
        description: null,
      });

      return res.status(201).json({
        success: true,
        data: request,
        message: 'Хүсэлт амжилттай илгээгдлээ.',
      });
    } catch (error: any) {
      const message = error?.message || 'Хүсэлт илгээх үед алдаа гарлаа.';
      const status = message.includes('Нэвтрэх') ? 401 : 400;

      return res.status(status).json({
        success: false,
        message,
      });
    }
  }

  async createBusinessUpgradeRequest(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id) {
        return res.status(401).json({
          success: false,
          message: 'Нэвтрэх шаардлагатай.',
        });
      }

      if (!actor.role || !['user', 'businessman', 'admin'].includes(actor.role)) {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const user = await this.getCurrentUser(actor);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Хэрэглэгч олдсонгүй.',
        });
      }

      if (user.role !== 'user') {
        return res.status(400).json({
          success: false,
          message: 'Та аль хэдийн бизнес эрхтэй байна.',
        });
      }

      const body = req.body as Record<string, unknown>;
      const request = await this.service.createBusinessUpgradeRequest({
        userId: user.id,
        userRole: user.role,
        userName: user.name,
        userEmail: user.email,
        businessName: toText(body.businessName) || null,
        businessCategory: toText(body.businessCategory) || toText(body.businessType) || null,
        suggestedCategory: toText(body.suggestedCategory) || null,
        phone: toText(body.phone) || null,
        businessEmail: toText(body.businessEmail) || null,
        address: toText(body.address) || null,
        description: toText(body.description) || null,
        message: toText(body.message),
        priority: toPriority(body.priority),
      });

      return res.status(201).json({
        success: true,
        data: request,
        message: 'Бизнес эрхлэгч болох хүсэлт амжилттай илгээгдлээ.',
      });
    } catch (error: any) {
      const message = error?.message || 'Хүсэлт илгээх үед алдаа гарлаа.';

      if (message.includes('хүлээгдэж')) {
        return res.status(409).json({
          success: false,
          message,
        });
      }

      if (message.includes('бизнес эрхтэй') || message.includes('Бизнесийн мэдээлэл') || message.includes('Мессеж') || message.includes('Хэрэглэгч')) {
        return res.status(400).json({
          success: false,
          message,
        });
      }

      if (message.includes('Нэвтрэх')) {
        return res.status(401).json({
          success: false,
          message,
        });
      }

      return res.status(400).json({
        success: false,
        message,
      });
    }
  }

  async getMyRequests(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id) {
        return res.status(401).json({
          success: false,
          message: 'Нэвтрэх шаардлагатай.',
        });
      }

      const user = await this.getCurrentUser(actor);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Хэрэглэгч олдсонгүй.',
        });
      }

      const requests = await this.service.listMyRequests(user.id);

      return res.status(200).json({
        success: true,
        data: { requests },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Санал хүсэлтийг ачааллах үед алдаа гарлаа.',
      });
    }
  }

  async getMyRequestById(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id) {
        return res.status(401).json({
          success: false,
          message: 'Нэвтрэх шаардлагатай.',
        });
      }

      const user = await this.getCurrentUser(actor);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Хэрэглэгч олдсонгүй.',
        });
      }

      const request = await this.service.getMyRequestById(user.id, req.params.id);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Санал хүсэлтийг ачааллах үед алдаа гарлаа.',
      });
    }
  }

  async markMyRequestRead(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id) {
        return res.status(401).json({
          success: false,
          message: 'Нэвтрэх шаардлагатай.',
        });
      }

      const user = await this.getCurrentUser(actor);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Хэрэглэгч олдсонгүй.',
        });
      }

      const request = await this.service.markUserRead(user.id, req.params.id);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
        message: 'Уншсан төлөв шинэчлэгдлээ.',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Төлөв шинэчлэх үед алдаа гарлаа.',
      });
    }
  }

  async getAdminRequests(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const requests = await this.service.listAdminRequests({
        status: toStatus(req.query.status) ?? 'all',
        category: toAdminCategoryFilter(req.query.category),
        role: toRoleFilter(req.query.role),
        search: toText(req.query.search),
        unread: String(req.query.unread).toLowerCase() === 'true',
        requestType: toRequestTypeFilter(req.query.requestType),
      } as any);

      return res.status(200).json({
        success: true,
        data: { requests },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Санал хүсэлтийг ачааллах үед алдаа гарлаа.',
      });
    }
  }

  async getAdminRequestById(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const request = await this.service.getAdminRequestById(req.params.id);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Санал хүсэлтийг ачааллах үед алдаа гарлаа.',
      });
    }
  }

  async markAdminRead(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const request = await this.service.markAdminRead(req.params.id);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
        message: 'Уншсан төлөв шинэчлэгдлээ.',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Төлөв шинэчлэх үед алдаа гарлаа.',
      });
    }
  }

  async replyToRequest(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const body = req.body as Record<string, unknown>;
      const reply = toText(body.reply);
      const status = toStatus(body.status) ?? 'answered';

      if (!reply) {
        return res.status(400).json({
          success: false,
          message: 'Хариу бичнэ үү.',
        });
      }

      const request = await this.service.replyToRequest(req.params.id, {
        adminId: actor.id,
        adminName: actor.name ?? 'Admin',
        reply,
        status,
      });

      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
        message: 'Хариу амжилттай илгээгдлээ.',
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error?.message || 'Хариу илгээх үед алдаа гарлаа.',
      });
    }
  }

  async approveBusinessUpgrade(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const request = await this.service.approveBusinessUpgrade(req.params.id, {
        adminId: actor.id,
        adminName: actor.name ?? 'Admin',
        adminReply: toText(req.body?.adminReply) || toText(req.body?.reason) || null,
      });

      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
        message: 'Бизнес эрхлэгч болох хүсэлт зөвшөөрөгдлөө.',
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error?.message || 'Хүсэлт зөвшөөрөх үед алдаа гарлаа.',
      });
    }
  }

  async rejectBusinessUpgrade(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const request = await this.service.rejectBusinessUpgrade(req.params.id, {
        adminId: actor.id,
        adminName: actor.name ?? 'Admin',
        adminReply: toText(req.body?.adminReply) || toText(req.body?.reason) || null,
      });

      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
        message: 'Бизнес эрхлэгч болох хүсэлт татгалзагдлаа.',
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error?.message || 'Хүсэлт татгалзах үед алдаа гарлаа.',
      });
    }
  }

  async updateStatus(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const status = toStatus(req.body?.status);
      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'Төлөв буруу байна.',
        });
      }

      const request = await this.service.updateStatus(req.params.id, status);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        data: { request },
        message: 'Төлөв амжилттай шинэчлэгдлээ.',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Төлөв шинэчлэх үед алдаа гарлаа.',
      });
    }
  }

  async deleteRequest(req: Request, res: Response) {
    try {
      const actor = getActor(req);

      if (!actor.id || actor.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Танд энэ үйлдлийг хийх эрх байхгүй.',
        });
      }

      const deleted = await this.service.deleteRequest(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Санал хүсэлт олдсонгүй.',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Санал хүсэлт устгагдлаа.',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Устгах үед алдаа гарлаа.',
      });
    }
  }
}
