import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { Business } from '../entities/Business';
import { ServiceService } from '../services/ServiceService';
import { hasValidCoordinates, resolveCoordinatePair } from '../utils/businessLocation';

type BusinessStatus = 'active' | 'flagged' | 'inactive';

type BusinessLocationDTO = {
  address: string;
  googleMapsUrl?: string | null;
  latitude: number | null;
  longitude: number | null;
  coordinates: [number, number] | null;
};

type BusinessDTO = {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  address: string;
  city: string;
  phone?: string;
  employeesCount?: number | null;
  googleMapsUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: BusinessStatus;
  isApproved: boolean;
  location: BusinessLocationDTO;
  createdAt?: Date;
  updatedAt?: Date;
  imageUrl?: string | null;
  coverImage?: string | null;
  photo?: string | null;
  thumbnail?: string;
  serviceCount: number;
  ratingAvg?: number;
  reviewsCountTotal: number;
  services: Array<{
    id: string;
    name: string;
    title?: string;
    category?: string;
    categoryId?: string;
    description?: string;
    price: number;
    duration: number;
    image?: string;
    imageUrl?: string | null;
    coverImage?: string | null;
    photo?: string | null;
    thumbnail?: string;
    address?: string;
    locationId?: string;
    businessId?: string | null;
    rating?: number;
    reviewsCount?: number;
    bookingCount?: number;
    status?: 'active' | 'inactive' | 'pending';
  }>;
};

type PublicBusinessDTO = {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  address: string;
  city: string;
  phone?: string;
  employeesCount?: number | null;
  googleMapsUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: BusinessStatus;
  isApproved: boolean;
  location: BusinessLocationDTO;
  createdAt?: Date;
  updatedAt?: Date;
  serviceCount: number;
  ratingAvg?: number;
  reviewsCountTotal: number;
  imageUrl?: string | null;
  coverImage?: string | null;
  photo?: string | null;
  thumbnail?: string;
};

type BusinessMapDTO = PublicBusinessDTO & {
  latitude: number;
  longitude: number;
};

export class BusinessController {
  private serviceService = new ServiceService();

  private getBusinessRepository() {
    return AppDataSource.getRepository(Business);
  }

  private async fetchBusinessesWithLocation() {
    return this.getBusinessRepository().find({
      relations: ['location'],
      order: { createdAt: 'DESC' },
    });
  }

  private getBusinessCoordinates(business: Business): { latitude: number | null; longitude: number | null } {
    return resolveCoordinatePair({
      latitude: business.latitude,
      longitude: business.longitude,
      location: business.location
        ? {
            latitude: business.location.latitude,
            longitude: business.location.longitude,
          }
        : null,
      googleMapsUrl: business.googleMapsUrl,
    });
  }

  private buildServiceStats(services: Awaited<ReturnType<ServiceService['getServices']>>) {
    const ratingValues = services
      .map((service) => (typeof service.rating === 'number' ? service.rating : null))
      .filter((value): value is number => value != null);

    const ratingAvg =
      ratingValues.length > 0 ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length : undefined;

    const reviewsCountTotal = services.reduce(
      (sum, service) => sum + (typeof service.reviewsCount === 'number' ? service.reviewsCount : 0),
      0,
    );

    return {
      serviceCount: services.length,
      ratingAvg,
      reviewsCountTotal,
    };
  }

  private isVisibleForPublicList(business: Business): boolean {
    return business.status === 'active';
  }

  private isVisibleForPublicMap(business: Business): boolean {
    return business.status === 'active' && hasValidCoordinates({
      latitude: business.latitude,
      longitude: business.longitude,
      location: business.location
        ? {
            latitude: business.location.latitude,
            longitude: business.location.longitude,
          }
        : null,
      googleMapsUrl: business.googleMapsUrl,
    });
  }

  private buildLocationDTO(business: Business, coordinates: { latitude: number | null; longitude: number | null }): BusinessLocationDTO {
    return {
      address: business.address,
      googleMapsUrl: business.googleMapsUrl ?? null,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      coordinates:
        coordinates.latitude !== null && coordinates.longitude !== null
          ? [coordinates.longitude, coordinates.latitude]
          : null,
    };
  }

  private async toBusinessDTO(
    business: Business,
    services?: Awaited<ReturnType<ServiceService['getServices']>>,
  ): Promise<BusinessDTO> {
    const businessServices =
      services ?? (await this.serviceService.getServices(business.id, { includeUnapproved: true }));

    const firstServiceCategory =
      businessServices.find((s) => typeof s.category === 'string')?.category ?? undefined;

    const category =
      (business.category ?? firstServiceCategory ?? 'gym').toString().toLowerCase();

    const phone =
      business.phone ??
      (businessServices[0] && typeof businessServices[0].phone === 'string'
        ? businessServices[0].phone
        : undefined);

    const coordinates = this.getBusinessCoordinates(business);
    const serviceStats = this.buildServiceStats(businessServices);
    const thumbnail =
      business.imageUrl ??
      businessServices[0]?.thumbnail ??
      businessServices[0]?.imageUrl ??
      businessServices[0]?.image ??
      undefined;

    return {
      id: business.id,
      ownerId: business.ownerId,
      name: business.name,
      description: business.description ?? '',
      category,
      address: business.address,
      city: business.city,
      phone: phone ?? undefined,
      employeesCount: business.employeesCount ?? null,
      googleMapsUrl: business.googleMapsUrl ?? null,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      status: business.status,
      isApproved: business.status === 'active',
      location: this.buildLocationDTO(business, coordinates),
      createdAt: business.createdAt,
      updatedAt: business.updatedAt,
      imageUrl: business.imageUrl ?? null,
      coverImage: business.imageUrl ?? null,
      photo: business.imageUrl ?? null,
      thumbnail,
      serviceCount: serviceStats.serviceCount,
      ratingAvg: serviceStats.ratingAvg,
      reviewsCountTotal: serviceStats.reviewsCountTotal,
      services: businessServices.map((s) => ({
        id: s.id,
        name: s.name,
        title: s.title,
        category:
          typeof s.category === 'string' ? s.category : (s.category as any)?.name ?? category,
        categoryId: s.categoryId,
        description: s.description,
        price: Number(s.price ?? 0),
        duration: Number(s.duration ?? 0),
        image: s.image,
        imageUrl: s.imageUrl ?? null,
        coverImage: s.coverImage ?? null,
        photo: s.photo ?? null,
        thumbnail: s.thumbnail,
        address: s.address,
        locationId: s.locationId,
        businessId: s.businessId ?? null,
        rating: typeof s.rating === 'number' ? s.rating : undefined,
        reviewsCount: typeof s.reviewsCount === 'number' ? s.reviewsCount : undefined,
        bookingCount: typeof s.bookingCount === 'number' ? s.bookingCount : undefined,
        status: s.status,
      })),
    };
  }

  private async toPublicBusinessDTO(business: Business): Promise<PublicBusinessDTO> {
    const services = await this.serviceService.getServices(business.id, { includeUnapproved: false });
    const coordinates = this.getBusinessCoordinates(business);
    const serviceStats = this.buildServiceStats(services);

    return {
      id: business.id,
      ownerId: business.ownerId,
      name: business.name,
      description: business.description ?? '',
      category: (business.category ?? 'gym').toString().toLowerCase(),
      address: business.address,
      city: business.city,
      phone: business.phone ?? undefined,
      employeesCount: business.employeesCount ?? null,
      googleMapsUrl: business.googleMapsUrl ?? null,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      status: business.status,
      isApproved: business.status === 'active',
      location: this.buildLocationDTO(business, coordinates),
      createdAt: business.createdAt,
      updatedAt: business.updatedAt,
      serviceCount: serviceStats.serviceCount,
      ratingAvg: serviceStats.ratingAvg,
      reviewsCountTotal: serviceStats.reviewsCountTotal,
      imageUrl: business.imageUrl ?? null,
      coverImage: business.imageUrl ?? null,
      photo: business.imageUrl ?? null,
      thumbnail: services[0]?.thumbnail || services[0]?.image || business.imageUrl || undefined,
    };
  }

  private async toMapBusinessDTO(business: Business): Promise<BusinessMapDTO> {
    const publicDto = await this.toPublicBusinessDTO(business);

    if (publicDto.latitude === null || publicDto.longitude === null) {
      throw new Error(`Business ${business.id} is missing map coordinates`);
    }

    return {
      ...publicDto,
      latitude: publicDto.latitude,
      longitude: publicDto.longitude,
    };
  }

  /**
   * GET /api/businesses/me
   * Returns businesses owned by the current logged-in businessman.
   * Shape is aligned with frontend AppContext Business type.
   */
  async getMyBusinesses(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id as string | undefined;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const businesses = await this.getBusinessRepository().find({
        where: { ownerId: userId },
        relations: ['location'],
        order: { createdAt: 'DESC' },
      });

      const result: BusinessDTO[] = [];
      for (const business of businesses) {
        const services = await this.serviceService.getServices(business.id, { includeUnapproved: true });
        result.push(await this.toBusinessDTO(business, services));
      }

      return res.status(200).json({
        success: true,
        data: {
          businesses: result,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch my businesses',
      });
    }
  }

  /**
   * GET /api/businesses
   * Public business list for the marketplace directory.
   */
  async getPublicBusinesses(req: Request, res: Response) {
    try {
      const businesses = await this.fetchBusinessesWithLocation();
      const visibleBusinesses = businesses.filter((business) => this.isVisibleForPublicList(business));

      const result: PublicBusinessDTO[] = [];
      for (const business of visibleBusinesses) {
        result.push(await this.toPublicBusinessDTO(business));
      }

      return res.status(200).json({
        success: true,
        data: {
          businesses: result,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch businesses',
      });
    }
  }

  /**
   * GET /api/businesses/map
   * Public map-ready payload: only businesses with valid coordinates and active status.
   */
  async getPublicBusinessesForMap(req: Request, res: Response) {
    try {
      const businesses = await this.fetchBusinessesWithLocation();
      const visibleBusinesses = businesses.filter((business) => this.isVisibleForPublicMap(business));

      const result: BusinessMapDTO[] = [];
      for (const business of visibleBusinesses) {
        result.push(await this.toMapBusinessDTO(business));
      }

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch businesses for map',
      });
    }
  }

  /**
   * GET /api/businesses/:id
   * Public detail endpoint for a single business. Owners/admins can also view non-public rows.
   */
  async getBusinessById(req: Request, res: Response) {
    try {
      const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Business id is required',
        });
      }

      const business = await this.getBusinessRepository().findOne({
        where: { id },
        relations: ['location'],
      });

      if (!business) {
        return res.status(404).json({
          success: false,
          message: 'Бизнес олдсонгүй',
        });
      }

      const user = (req as any).user as { id?: string; role?: string } | undefined;
      const canViewPrivate =
        Boolean(user?.id && user.id === business.ownerId) || user?.role === 'admin';

      if (business.status !== 'active' && !canViewPrivate) {
        return res.status(404).json({
          success: false,
          message: 'Бизнес олдсонгүй',
        });
      }

      const services = await this.serviceService.getServices(business.id, {
        includeUnapproved: canViewPrivate,
      });

      const businessDto = await this.toBusinessDTO(business, services);

      return res.status(200).json({
        success: true,
        data: {
          business: businessDto,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch business details',
      });
    }
  }
}
