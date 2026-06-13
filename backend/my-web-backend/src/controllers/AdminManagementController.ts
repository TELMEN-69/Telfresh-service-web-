import { Request, Response } from 'express';
import { ILike } from 'typeorm';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';
import { Business } from '../entities/Business';
import { Location } from '../entities/Location';
import { Service } from '../entities/Service';
import { Review } from '../entities/Review';
import { Booking } from '../entities/Booking';
import { UserActivity } from '../entities/UserActivity';
import { Advertisement, AdvertisementStatus } from '../entities/Advertisement';
import { SystemSetting } from '../entities/SystemSetting';
import { AnalyticsService } from '../services/AnalyticsService';

type BusinessStatus = 'active' | 'flagged' | 'inactive';

type AdminUserDetail = {
  id: string;
  email: string;
  name: string;
  phone?: string;
  avatar?: string;
  role: 'user' | 'businessman' | 'admin';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  bookingsCount: number;
  reviewsCount: number;
  businessesCount: number;
};

type AdminBusinessStats = {
  serviceCount: number;
  averageRating: number;
  reviewCount: number;
  bookingCount: number;
};

type AdminBusinessPayload = {
  id: string;
  ownerId: string;
  name: string;
  description?: string | null;
  category?: string | null;
  address: string;
  city: string;
  phone?: string | null;
  status: BusinessStatus;
  employeesCount?: number | null;
  googleMapsUrl?: string | null;
  imageUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
  location?: {
    id: string;
    name: string;
    address: string;
    city: string;
    ownerId?: string | null;
  };
  stats: AdminBusinessStats;
};

type AdminAdvertisementPayload = {
  id: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  targetUrl?: string | null;
  status: AdvertisementStatus;
  viewsCount: number;
  createdBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type AdminSettingPayload = {
  id: string;
  key: string;
  value: string;
  description?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type AdminUserPayload = {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatar?: string | null;
  role: 'user' | 'businessman' | 'admin';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  bookingsCount: number;
  reviewsCount: number;
  businessesCount: number;
};

type DashboardResponse = {
  cards: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    totalBusinesses: number;
    flaggedBusinesses: number;
    totalServices: number;
    totalBookings: number;
    totalAdvertisements: number;
    pendingAdvertisements: number;
    totalSystemSettings: number;
    totalActivities: number;
  };
  userActivityByAction: Array<{ action: string; count: number }>;
  servicePlaceRatings: Array<{
    id: string;
    name: string;
    status: BusinessStatus;
    serviceCount: number;
    averageRating: number;
    reviewCount: number;
    bookingCount: number;
  }>;
  advertisementViews: Array<{
    id: string;
    title: string;
    status: AdvertisementStatus;
    viewsCount: number;
    targetUrl?: string | null;
    updatedAt: Date;
  }>;
  bookingTrends: Array<{
    date: string;
    bookings: number;
    revenue: number;
  }>;
  topCategories: Array<{
    id: string;
    name: string;
    serviceCount: number;
    totalReviews: number;
    totalBookings: number;
    averageRating: number;
  }>;
};

const DEFAULT_SETTINGS: Array<Pick<AdminSettingPayload, 'key' | 'value' | 'description'>> = [
  {
    key: 'siteName',
    value: 'Smart Service Marketplace System',
    description: 'System display name',
  },
  {
    key: 'supportEmail',
    value: 'support@telfresh.com',
    description: 'Support contact email',
  },
  {
    key: 'maintenanceMode',
    value: 'false',
    description: 'Enable or disable maintenance mode',
  },
  {
    key: 'featuredAdvertisementsEnabled',
    value: 'true',
    description: 'Controls whether advertisements are visible on the frontend',
  },
];

function getAdminId(req: Request): string | null {
  const decoded = (req as any).user as { id?: string } | undefined;
  return decoded?.id ?? null;
}

function parseText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parseOptionalText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const parsed = parseText(value);
  return parsed.length > 0 ? parsed : null;
}

function parseBusinessStatus(value: unknown): BusinessStatus | null {
  const raw = parseText(value).toLowerCase();
  if (raw === 'active' || raw === 'flagged' || raw === 'inactive') return raw;
  return null;
}

function parseAdvertisementStatus(value: unknown): AdvertisementStatus | null {
  const raw = parseText(value).toLowerCase();
  if (raw === 'pending' || raw === 'approved' || raw === 'rejected' || raw === 'inactive' || raw === 'archived') return raw;
  return null;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function mapAdvertisementPayload(ad: Advertisement): AdminAdvertisementPayload {
  return {
    id: ad.id,
    title: ad.title,
    description: ad.description,
    imageUrl: ad.imageUrl ?? null,
    targetUrl: ad.targetUrl ?? null,
    status: ad.status,
    viewsCount: ad.viewsCount,
    createdBy: ad.createdBy ?? null,
    createdAt: ad.createdAt,
    updatedAt: ad.updatedAt,
  };
}

function createEmptyDashboardResponse(): DashboardResponse {
  return {
    cards: {
      totalUsers: 0,
      activeUsers: 0,
      inactiveUsers: 0,
      totalBusinesses: 0,
      flaggedBusinesses: 0,
      totalServices: 0,
      totalBookings: 0,
      totalAdvertisements: 0,
      pendingAdvertisements: 0,
      totalSystemSettings: 0,
      totalActivities: 0,
    },
    userActivityByAction: [],
    servicePlaceRatings: [],
    advertisementViews: [],
    bookingTrends: [],
    topCategories: [],
  };
}

function createDefaultSettingsPayload(): AdminSettingPayload[] {
  return DEFAULT_SETTINGS.map((item, index) => ({
    id: `default-setting-${index + 1}`,
    key: item.key,
    value: item.value,
    description: item.description ?? null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }));
}

function mapUserPayload(user: User, stats: { bookingsCount: number; reviewsCount: number; businessesCount: number }): AdminUserPayload {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone ?? null,
    avatar: user.avatar ?? null,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    bookingsCount: stats.bookingsCount,
    reviewsCount: stats.reviewsCount,
    businessesCount: stats.businessesCount,
  };
}

export class AdminManagementController {
  private userRepository = AppDataSource.getRepository(User);
  private businessRepository = AppDataSource.getRepository(Business);
  private locationRepository = AppDataSource.getRepository(Location);
  private serviceRepository = AppDataSource.getRepository(Service);
  private reviewRepository = AppDataSource.getRepository(Review);
  private bookingRepository = AppDataSource.getRepository(Booking);
  private activityRepository = AppDataSource.getRepository(UserActivity);
  private advertisementRepository = AppDataSource.getRepository(Advertisement);
  private settingRepository = AppDataSource.getRepository(SystemSetting);
  private analyticsService = new AnalyticsService();

  private async buildBusinessStats(businessId: string): Promise<AdminBusinessStats> {
    const stats = await this.serviceRepository
      .createQueryBuilder('service')
      .leftJoin('service.reviews', 'review')
      .leftJoin('service.bookings', 'booking')
      .select('COUNT(DISTINCT service.id)', 'serviceCount')
      .addSelect('COALESCE(AVG(review.rating), 0)', 'averageRating')
      .addSelect('COUNT(review.id)', 'reviewCount')
      .addSelect('COUNT(DISTINCT booking.id)', 'bookingCount')
      .where('(service.businessId = :businessId OR service.locationId = :businessId)', { businessId })
      .getRawOne<{
        serviceCount: string;
        averageRating: string;
        reviewCount: string;
        bookingCount: string;
      }>();

    return {
      serviceCount: toNumber(stats?.serviceCount),
      averageRating: Number.parseFloat(String(stats?.averageRating ?? 0)) || 0,
      reviewCount: toNumber(stats?.reviewCount),
      bookingCount: toNumber(stats?.bookingCount),
    };
  }

  private async mapBusiness(business: Business): Promise<AdminBusinessPayload> {
    const stats = await this.buildBusinessStats(business.id);

    return {
      id: business.id,
      ownerId: business.ownerId,
      name: business.name,
      description: business.description ?? null,
      category: business.category ?? null,
      address: business.address,
      city: business.city,
      phone: business.phone ?? null,
      status: business.status,
      employeesCount: business.employeesCount ?? null,
      googleMapsUrl: business.googleMapsUrl ?? null,
      imageUrl: business.imageUrl ?? null,
      createdAt: business.createdAt,
      updatedAt: business.updatedAt,
      location: business.location
        ? {
            id: business.location.id,
            name: business.location.name,
            address: business.location.address,
            city: business.location.city,
            ownerId: business.location.ownerId ?? null,
          }
        : undefined,
      stats,
    };
  }

  private async ensureDefaultSettings(): Promise<void> {
    const count = await this.settingRepository.count();
    if (count > 0) return;

    for (const item of DEFAULT_SETTINGS) {
      const setting = this.settingRepository.create({
        key: item.key,
        value: item.value,
        description: item.description ?? null,
      });
      await this.settingRepository.save(setting);
    }
  }

  private async buildDashboardResponse(bookingTrendDays: number): Promise<DashboardResponse> {
    const cards = await this.analyticsService.getDashboardOverview();
    const totalBusinesses = await this.businessRepository.count();
    const flaggedBusinesses = await this.businessRepository.count({ where: { status: 'flagged' } });
    const totalServices = await this.serviceRepository.count();
    const totalAdvertisements = await this.advertisementRepository.count();
    const pendingAdvertisements = await this.advertisementRepository.count({ where: { status: 'pending' } });
    const totalSystemSettings = await this.settingRepository.count();
    const totalActivities = await this.activityRepository.count();

    const recentActivities = await this.activityRepository.find({
      order: { createdAt: 'DESC' },
      take: 50,
    });

    const groupedByAction = recentActivities.reduce<Record<string, number>>((acc, item) => {
      acc[item.action] = (acc[item.action] ?? 0) + 1;
      return acc;
    }, {});

    const userActivityByAction = Object.entries(groupedByAction).map(([action, count]) => ({ action, count }));

    const businesses = await this.businessRepository.find({
      relations: ['location'],
      order: { createdAt: 'DESC' },
      take: 10,
    });

    const servicePlaceRatings = await Promise.all(
      businesses.map(async (business) => {
        const stats = await this.buildBusinessStats(business.id);
        return {
          id: business.id,
          name: business.name,
          status: business.status,
          serviceCount: stats.serviceCount,
          averageRating: stats.averageRating,
          reviewCount: stats.reviewCount,
          bookingCount: stats.bookingCount,
        };
      })
    );

    const advertisementViews = (await this.advertisementRepository.find({
      order: { viewsCount: 'DESC', updatedAt: 'DESC' },
      take: 10,
    })).map((ad) => ({
      id: ad.id,
      title: ad.title,
      status: ad.status,
      viewsCount: ad.viewsCount,
      targetUrl: ad.targetUrl ?? null,
      updatedAt: ad.updatedAt,
    }));

    const bookingTrends = await this.analyticsService.getBookingTrends(bookingTrendDays);
    const topCategories = await this.analyticsService.getPopularCategories(10);

    return {
      cards: {
        totalUsers: cards.totalUsers,
        activeUsers: await this.userRepository.count({ where: { isActive: true } }),
        inactiveUsers: await this.userRepository.count({ where: { isActive: false } }),
        totalBusinesses,
        flaggedBusinesses,
        totalServices,
        totalBookings: cards.totalBookings,
        totalAdvertisements,
        pendingAdvertisements,
        totalSystemSettings,
        totalActivities,
      },
      userActivityByAction,
      servicePlaceRatings,
      advertisementViews,
      bookingTrends,
      topCategories,
    };
  }

  async getDashboard(req: Request, res: Response) {
    try {
      const payload = await this.buildDashboardResponse(365);

      return res.status(200).json({
        success: true,
        message: 'Dashboard data retrieved successfully',
        data: payload,
      });
    } catch {
      return res.status(200).json({
        success: true,
        message: 'OK',
        data: createEmptyDashboardResponse(),
      });
    }
  }

  async getReports(req: Request, res: Response) {
    try {
      const rawDays = Number.parseInt(String(req.query.days ?? '365'), 10);
      const bookingTrendDays = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(rawDays, 3650) : 365;
      const payload = await this.buildDashboardResponse(bookingTrendDays);

      return res.status(200).json({
        success: true,
        message: 'Reports data retrieved successfully',
        data: payload,
      });
    } catch {
      return res.status(200).json({
        success: true,
        message: 'OK',
        data: createEmptyDashboardResponse(),
      });
    }
  }

  async getServicePlaces(req: Request, res: Response) {
    try {
      const search = parseText(req.query.q);
      const status = parseBusinessStatus(req.query.status);

      const qb = this.businessRepository
        .createQueryBuilder('business')
        .leftJoinAndSelect('business.location', 'location')
        .orderBy('business.createdAt', 'DESC');

      if (search) {
        qb.andWhere(
          '(business.name ILIKE :search OR business.address ILIKE :search OR business.city ILIKE :search OR business.description ILIKE :search)',
          { search: `%${search}%` }
        );
      }

      if (status) {
        qb.andWhere('business.status = :status', { status });
      }

      const businesses = await qb.getMany();
      const servicePlaces = await Promise.all(businesses.map((business) => this.mapBusiness(business)));

      return res.status(200).json({
        success: true,
        message: `Found ${servicePlaces.length} service places`,
        data: { servicePlaces },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch service places',
      });
    }
  }

  async createServicePlace(req: Request, res: Response) {
    try {
      const adminId = getAdminId(req);
      if (!adminId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const body = req.body as Record<string, unknown>;
      const name = parseText(body.name);
      const address = parseText(body.address);
      const city = parseText(body.city);
      const ownerId = parseText(body.ownerId) || adminId;

      if (!name || !address || !city) {
        return res.status(400).json({
          success: false,
          message: 'name, address and city are required',
        });
      }

      const owner = await this.userRepository.findOne({
        where: { id: ownerId },
        select: ['id', 'role', 'email'],
      });

      if (!owner) {
        return res.status(404).json({
          success: false,
          message: 'Owner user not found',
        });
      }

      const businessStatus = parseBusinessStatus(body.status) ?? 'active';
      const employeesCount =
        body.employeesCount === undefined || body.employeesCount === null
          ? null
          : toNumber(body.employeesCount, NaN);

      if (employeesCount !== null && (!Number.isInteger(employeesCount) || employeesCount <= 0)) {
        return res.status(400).json({
          success: false,
          message: 'employeesCount must be a positive integer',
        });
      }

      const googleMapsUrl = parseOptionalText(body.googleMapsUrl);
      const imageUrl = parseOptionalText(body.imageUrl);
      const phone = parseOptionalText(body.phone);
      const description = parseOptionalText(body.description);
      const category = parseOptionalText(body.category);

      const result = await AppDataSource.transaction(async (manager) => {
        const location = manager.create(Location, {
          name,
          address,
          city,
          latitude: null,
          longitude: null,
          ownerId,
        });

        const savedLocation = await manager.save(Location, location);

        const business = manager.create(Business, {
          ownerId,
          name,
          description,
          category,
          address,
          city,
          phone,
          status: businessStatus,
          employeesCount,
          googleMapsUrl,
          imageUrl,
          locationId: savedLocation.id,
          latitude: null,
          longitude: null,
        });

        const savedBusiness = await manager.save(Business, business);

        return { savedBusiness, savedLocation };
      });

      const payload = await this.mapBusiness({
        ...result.savedBusiness,
        location: result.savedLocation,
      });

      return res.status(201).json({
        success: true,
        message: 'Service place created successfully',
        data: { servicePlace: payload },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to create service place',
      });
    }
  }

  async updateServicePlace(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const business = await this.businessRepository.findOne({
        where: { id },
        relations: ['location'],
      });

      if (!business) {
        return res.status(404).json({
          success: false,
          message: 'Service place not found',
        });
      }

      const body = req.body as Record<string, unknown>;

      if (Object.prototype.hasOwnProperty.call(body, 'name')) {
        const nextName = parseText(body.name);
        if (!nextName) {
          return res.status(400).json({ success: false, message: 'name cannot be empty' });
        }
        business.name = nextName;
        if (business.location) business.location.name = nextName;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'address')) {
        const nextAddress = parseText(body.address);
        if (!nextAddress) {
          return res.status(400).json({ success: false, message: 'address cannot be empty' });
        }
        business.address = nextAddress;
        if (business.location) business.location.address = nextAddress;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'city')) {
        const nextCity = parseText(body.city);
        if (!nextCity) {
          return res.status(400).json({ success: false, message: 'city cannot be empty' });
        }
        business.city = nextCity;
        if (business.location) business.location.city = nextCity;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'description')) {
        business.description = parseOptionalText(body.description);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'category')) {
        business.category = parseOptionalText(body.category);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'phone')) {
        business.phone = parseOptionalText(body.phone);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'googleMapsUrl')) {
        business.googleMapsUrl = parseOptionalText(body.googleMapsUrl);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'imageUrl')) {
        business.imageUrl = parseOptionalText(body.imageUrl);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'employeesCount')) {
        const employeesCount =
          body.employeesCount === null || body.employeesCount === undefined
            ? null
            : toNumber(body.employeesCount, NaN);

        if (employeesCount !== null && (!Number.isInteger(employeesCount) || employeesCount <= 0)) {
          return res.status(400).json({
            success: false,
            message: 'employeesCount must be a positive integer',
          });
        }

        business.employeesCount = employeesCount;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'status')) {
        const status = parseBusinessStatus(body.status);
        if (!status) {
          return res.status(400).json({
            success: false,
            message: 'Invalid status value',
          });
        }
        business.status = status;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'imageUrl')) {
        business.imageUrl = parseOptionalText(body.imageUrl);
      }

      await this.businessRepository.save(business);
      if (business.location) {
        await this.locationRepository.save(business.location);
      }

      const updated = await this.businessRepository.findOne({
        where: { id },
        relations: ['location'],
      });

      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Service place not found',
        });
      }

      const payload = await this.mapBusiness(updated);

      return res.status(200).json({
        success: true,
        message: 'Service place updated successfully',
        data: { servicePlace: payload },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update service place',
      });
    }
  }

  async deleteServicePlace(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const business = await this.businessRepository.findOne({
        where: { id },
      });

      if (!business) {
        return res.status(404).json({
          success: false,
          message: 'Service place not found',
        });
      }

      if (business.locationId) {
        await this.locationRepository.delete({ id: business.locationId });
      } else {
        await this.businessRepository.delete({ id });
      }

      return res.status(200).json({
        success: true,
        message: 'Service place deleted successfully',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to delete service place',
      });
    }
  }

  async updateServicePlaceStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const status = parseBusinessStatus(req.body?.status);

      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'status must be active, flagged, or inactive',
        });
      }

      const business = await this.businessRepository.findOne({
        where: { id },
      });

      if (!business) {
        return res.status(404).json({
          success: false,
          message: 'Service place not found',
        });
      }

      business.status = status;
      await this.businessRepository.save(business);

      return res.status(200).json({
        success: true,
        message: 'Service place status updated successfully',
        data: { servicePlace: { id: business.id, status: business.status } },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update service place status',
      });
    }
  }

  async updateServicePlaceFlag(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const flagged = typeof req.body?.flagged === 'boolean' ? req.body.flagged : null;

      if (flagged === null) {
        return res.status(400).json({
          success: false,
          message: 'flagged must be a boolean',
        });
      }

      const business = await this.businessRepository.findOne({
        where: { id },
      });

      if (!business) {
        return res.status(404).json({
          success: false,
          message: 'Service place not found',
        });
      }

      business.status = flagged ? 'flagged' : 'active';
      await this.businessRepository.save(business);

      return res.status(200).json({
        success: true,
        message: 'Service place flag updated successfully',
        data: {
          servicePlace: {
            id: business.id,
            status: business.status,
          },
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update service place flag',
      });
    }
  }

  async getUsers(req: Request, res: Response) {
    try {
      const search = parseText(req.query.q);
      const qb = this.userRepository
        .createQueryBuilder('user')
        .orderBy('user.createdAt', 'DESC');

      if (search) {
        qb.andWhere('(user.name ILIKE :search OR user.email ILIKE :search)', {
          search: `%${search}%`,
        });
      }

      const users = await qb.getMany();

      const payload = await Promise.all(
        users.map(async (user) => {
          const bookingsCount = await this.bookingRepository.count({ where: { userId: user.id } });
          const reviewsCount = await this.reviewRepository.count({ where: { userId: user.id } });
          const businessesCount = await this.businessRepository.count({ where: { ownerId: user.id } });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            phone: user.phone ?? undefined,
            avatar: user.avatar ?? undefined,
            role: user.role,
            isActive: user.isActive,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            bookingsCount,
            reviewsCount,
            businessesCount,
          } satisfies AdminUserDetail;
        })
      );

      return res.status(200).json({
        success: true,
        message: `Found ${payload.length} users`,
        data: { users: payload },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch users',
      });
    }
  }

  async getUserById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const user = await this.userRepository.findOne({
        where: { id },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      const bookingsCount = await this.bookingRepository.count({ where: { userId: user.id } });
      const reviewsCount = await this.reviewRepository.count({ where: { userId: user.id } });
      const businessesCount = await this.businessRepository.count({ where: { ownerId: user.id } });

      return res.status(200).json({
        success: true,
        data: {
          user: mapUserPayload(user, { bookingsCount, reviewsCount, businessesCount }),
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch user',
      });
    }
  }

  async updateUser(req: Request, res: Response) {
    try {
      const adminId = getAdminId(req);
      const { id } = req.params;
      const body = req.body as Record<string, unknown>;

      const user = await this.userRepository.findOne({
        where: { id },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      const isSelf = Boolean(adminId && adminId === user.id);

      if (Object.prototype.hasOwnProperty.call(body, 'name')) {
        const nextName = parseText(body.name);
        if (!nextName) {
          return res.status(400).json({ success: false, message: 'name cannot be empty' });
        }
        user.name = nextName;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'phone')) {
        user.phone = parseOptionalText(body.phone);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'avatar')) {
        user.avatar = parseOptionalText(body.avatar);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'role')) {
        const nextRole = parseText(body.role).toLowerCase();
        if (!['user', 'businessman', 'admin'].includes(nextRole)) {
          return res.status(400).json({ success: false, message: 'Invalid role value' });
        }

        if (isSelf && nextRole !== 'admin') {
          return res.status(403).json({
            success: false,
            message: 'You cannot change your own admin role',
          });
        }

        user.role = nextRole as 'user' | 'businessman' | 'admin';
      }

      if (Object.prototype.hasOwnProperty.call(body, 'isActive')) {
        const nextIsActive =
          typeof body.isActive === 'boolean'
            ? body.isActive
            : typeof body.isActive === 'string'
              ? ['true', '1', 'yes', 'on'].includes(body.isActive.toLowerCase())
              : null;

        if (nextIsActive === null) {
          return res.status(400).json({ success: false, message: 'Invalid isActive value' });
        }

        if (isSelf && nextIsActive === false) {
          return res.status(403).json({
            success: false,
            message: 'You cannot deactivate your own account',
          });
        }

        user.isActive = nextIsActive;
      }

      const saved = await this.userRepository.save(user);
      const bookingsCount = await this.bookingRepository.count({ where: { userId: saved.id } });
      const reviewsCount = await this.reviewRepository.count({ where: { userId: saved.id } });
      const businessesCount = await this.businessRepository.count({ where: { ownerId: saved.id } });

      return res.status(200).json({
        success: true,
        message: 'User updated successfully',
        data: {
          user: mapUserPayload(saved, { bookingsCount, reviewsCount, businessesCount }),
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update user',
      });
    }
  }

  async updateUserStatus(req: Request, res: Response) {
    try {
      const adminId = getAdminId(req);
      const { id } = req.params;
      const body = req.body as { isActive?: boolean; status?: string };
      const nextIsActive =
        typeof body.isActive === 'boolean'
          ? body.isActive
          : typeof body.status === 'string'
            ? body.status.toLowerCase() === 'active'
            : null;

      if (nextIsActive === null) {
        return res.status(400).json({
          success: false,
          message: 'isActive or status is required',
        });
      }

      if (adminId && adminId === id && nextIsActive === false) {
        return res.status(403).json({
          success: false,
          message: 'You cannot deactivate your own account',
        });
      }

      const user = await this.userRepository.findOne({
        where: { id },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      if (adminId && adminId === user.id && nextIsActive === false) {
        return res.status(403).json({
          success: false,
          message: 'You cannot deactivate your own account',
        });
      }

      user.isActive = nextIsActive;
      await this.userRepository.save(user);

      return res.status(200).json({
        success: true,
        message: 'User status updated successfully',
        data: {
          user: {
            id: user.id,
            isActive: user.isActive,
          },
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update user status',
      });
    }
  }

  async deleteUser(req: Request, res: Response) {
    try {
      const adminId = getAdminId(req);
      const { id } = req.params;

      if (adminId && adminId === id) {
        return res.status(403).json({
          success: false,
          message: 'You cannot delete your own account',
        });
      }

      const deleteResult = await this.userRepository.delete({ id });

      if (deleteResult.affected === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to delete user',
      });
    }
  }

  async getAdvertisements(req: Request, res: Response) {
    try {
      const search = parseText(req.query.q);
      const status = parseAdvertisementStatus(req.query.status);

      const qb = this.advertisementRepository
        .createQueryBuilder('ad')
        .orderBy('ad.updatedAt', 'DESC');

      if (search) {
        qb.andWhere('(ad.title ILIKE :search OR ad.description ILIKE :search)', {
          search: `%${search}%`,
        });
      }

      if (status) {
        qb.andWhere('ad.status = :status', { status });
      }

      const ads = await qb.getMany();

      const payload: AdminAdvertisementPayload[] = ads.map((ad) => mapAdvertisementPayload(ad));

      return res.status(200).json({
        success: true,
        message: `Found ${payload.length} advertisements`,
        data: { advertisements: payload },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch advertisements',
      });
    }
  }

  async createAdvertisement(req: Request, res: Response) {
    try {
      const adminId = getAdminId(req);
      if (!adminId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const body = req.body as Record<string, unknown>;
      const title = parseText(body.title);
      const description = parseText(body.description);

      if (!title) {
        return res.status(400).json({ success: false, message: 'title cannot be empty' });
      }

      if (!description) {
        return res.status(400).json({ success: false, message: 'description cannot be empty' });
      }

      const viewsCount = toNumber(body.viewsCount, 0);
      if (!Number.isInteger(viewsCount) || viewsCount < 0) {
        return res.status(400).json({
          success: false,
          message: 'viewsCount must be a non-negative integer',
        });
      }

      const status = parseAdvertisementStatus(body.status) ?? 'pending';

      const ad = this.advertisementRepository.create({
        title,
        description,
        imageUrl: parseOptionalText(body.imageUrl),
        targetUrl: parseOptionalText(body.targetUrl),
        status,
        viewsCount,
        createdBy: adminId,
      });

      await this.advertisementRepository.save(ad);

      return res.status(201).json({
        success: true,
        message: 'Advertisement created successfully',
        data: {
          advertisement: mapAdvertisementPayload(ad),
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to create advertisement',
      });
    }
  }

  async updateAdvertisement(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const ad = await this.advertisementRepository.findOne({
        where: { id },
      });

      if (!ad) {
        return res.status(404).json({
          success: false,
          message: 'Advertisement not found',
        });
      }

      const body = req.body as Record<string, unknown>;

      if (Object.prototype.hasOwnProperty.call(body, 'title')) {
        const title = parseText(body.title);
        if (!title) {
          return res.status(400).json({ success: false, message: 'title cannot be empty' });
        }
        ad.title = title;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'description')) {
        const description = parseText(body.description);
        if (!description) {
          return res.status(400).json({ success: false, message: 'description cannot be empty' });
        }
        ad.description = description;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'imageUrl')) {
        ad.imageUrl = parseOptionalText(body.imageUrl);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'targetUrl')) {
        ad.targetUrl = parseOptionalText(body.targetUrl);
      }

      if (Object.prototype.hasOwnProperty.call(body, 'status')) {
        const status = parseAdvertisementStatus(body.status);
        if (!status) {
          return res.status(400).json({
            success: false,
            message: 'Invalid advertisement status',
          });
        }
        ad.status = status;
      }

      if (Object.prototype.hasOwnProperty.call(body, 'viewsCount')) {
        const nextViews = toNumber(body.viewsCount, NaN);
        if (!Number.isInteger(nextViews) || nextViews < 0) {
          return res.status(400).json({
            success: false,
            message: 'viewsCount must be a non-negative integer',
          });
        }
        ad.viewsCount = nextViews;
      }

      await this.advertisementRepository.save(ad);

      return res.status(200).json({
        success: true,
        message: 'Advertisement updated successfully',
        data: {
          advertisement: mapAdvertisementPayload(ad),
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update advertisement',
      });
    }
  }

  async updateAdvertisementStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const ad = await this.advertisementRepository.findOne({ where: { id } });

      if (!ad) {
        return res.status(404).json({
          success: false,
          message: 'Advertisement not found',
        });
      }

      const status = parseAdvertisementStatus(req.body?.status);
      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'Invalid advertisement status',
        });
      }

      ad.status = status;
      await this.advertisementRepository.save(ad);

      return res.status(200).json({
        success: true,
        message: 'Advertisement status updated successfully',
        data: {
          advertisement: mapAdvertisementPayload(ad),
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update advertisement status',
      });
    }
  }

  async approveAdvertisement(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const ad = await this.advertisementRepository.findOne({
        where: { id },
      });

      if (!ad) {
        return res.status(404).json({
          success: false,
          message: 'Advertisement not found',
        });
      }

      ad.status = 'approved';
      await this.advertisementRepository.save(ad);

      return res.status(200).json({
        success: true,
        message: 'Advertisement approved successfully',
        data: {
          advertisement: mapAdvertisementPayload(ad),
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to approve advertisement',
      });
    }
  }

  async deleteAdvertisement(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleteResult = await this.advertisementRepository.delete({ id });

      if (deleteResult.affected === 0) {
        return res.status(404).json({
          success: false,
          message: 'Advertisement not found',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Advertisement deleted successfully',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to delete advertisement',
      });
    }
  }

  async getSettings(req: Request, res: Response) {
    try {
      await this.ensureDefaultSettings();

      const settings = await this.settingRepository.find({
        order: { key: 'ASC' },
      });

      const payload: AdminSettingPayload[] = settings.map((setting) => ({
        id: setting.id,
        key: setting.key,
        value: setting.value,
        description: setting.description ?? null,
        createdAt: setting.createdAt,
        updatedAt: setting.updatedAt,
      }));

      return res.status(200).json({
        success: true,
        message: `Found ${payload.length} settings`,
        data: { settings: payload },
      });
    } catch {
      return res.status(200).json({
        success: true,
        message: 'OK',
        data: { settings: createDefaultSettingsPayload() },
      });
    }
  }

  async updateSettings(req: Request, res: Response) {
    try {
      const incoming = (req.body?.settings ?? req.body) as
        | Array<{ key?: string; value?: unknown; description?: unknown }>
        | Record<string, unknown>;

      const settingsInput: Array<{ key: string; value: string; description?: string | null }> = [];

      if (Array.isArray(incoming)) {
        for (const item of incoming) {
          const key = parseText(item?.key);
          if (!key) continue;
          settingsInput.push({
            key,
            value: String(item?.value ?? ''),
            description: parseOptionalText(item?.description),
          });
        }
      } else {
        for (const [key, rawValue] of Object.entries(incoming)) {
          if (key === 'settings') continue;

          if (rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue)) {
            const obj = rawValue as { value?: unknown; description?: unknown };
            settingsInput.push({
              key,
              value: String(obj.value ?? ''),
              description: parseOptionalText(obj.description),
            });
          } else {
            settingsInput.push({
              key,
              value: String(rawValue ?? ''),
            });
          }
        }
      }

      if (settingsInput.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'At least one setting is required',
        });
      }

      const saved = await AppDataSource.transaction(async (manager) => {
        const rows: SystemSetting[] = [];
        for (const item of settingsInput) {
          let setting = await manager.findOne(SystemSetting, { where: { key: item.key } });
          if (!setting) {
            setting = manager.create(SystemSetting, {
              key: item.key,
              value: item.value,
              description: item.description ?? null,
            });
          } else {
            setting.value = item.value;
            if (item.description !== undefined) {
              setting.description = item.description;
            }
          }

          rows.push(await manager.save(SystemSetting, setting));
        }
        return rows;
      });

      return res.status(200).json({
        success: true,
        message: 'Settings updated successfully',
        data: {
          settings: saved.map((setting) => ({
            id: setting.id,
            key: setting.key,
            value: setting.value,
            description: setting.description ?? null,
            createdAt: setting.createdAt,
            updatedAt: setting.updatedAt,
          })),
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update settings',
      });
    }
  }

  async getReportsSummary(req: Request, res: Response) {
    return this.getDashboard(req, res);
  }
}
