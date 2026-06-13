import { AppDataSource } from '../../data-source';
import { Service } from '../entities/Service';
import { Business } from '../entities/Business';
import { Category } from '../entities/Category';
import { uploadImageToCloudinary } from '../utils/cloudinaryUpload';

interface ServicePackageDTO {
  name: string;
  price: number;
  duration: string;
  sessions?: string;
  includes?: string[];
}

interface ServiceStaffMemberDTO {
  name: string;
  role: string;
  experience: string;
  image: string;
  specialties: string[];
  experienceYears?: number;
}

interface ServiceCategoryDTO {
  id: string;
  name: string;
  description?: string;
}

interface ServiceLocationDTO {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
}

interface ServiceReviewDTO {
  id: string;
  userId: string;
  serviceId: string;
  rating: number;
  comment?: string;
  createdAt?: Date;
  updatedAt?: Date;
  user?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    role: 'user' | 'businessman' | 'admin';
    createdAt?: Date;
    updatedAt?: Date;
  };
}

export interface ServiceDetailDTO {
  id: string;
  name: string;
  title?: string;
  category?: string | ServiceCategoryDTO;
  categoryId?: string;
  description?: string;
  price: number;
  duration: number;
  image?: string;
  imageUrl?: string;
  coverImage?: string;
  photo?: string;
  thumbnail?: string;
  address?: string;
  location?: string | ServiceLocationDTO;
  locationId?: string;
  businessId?: string;
  rating?: number;
  reviewsCount?: number;
  bookingCount?: number;
  status?: 'active' | 'inactive' | 'pending';
  photos?: string[];
  amenities?: string[];
  workingHours?: string | Record<string, { open: string; close: string }>;
  gallery?: string[];
  employeesCount?: number;
  languages?: string[];
  lat?: number;
  lng?: number;
  website?: string;
  phone?: string;
  email?: string;
  packages?: ServicePackageDTO[];
  staff?: ServiceStaffMemberDTO[];
  reviews?: ServiceReviewDTO[];
  isApproved?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const normalizePackages = (value: unknown): ServicePackageDTO[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ServicePackageDTO => {
    return !!item && typeof item === 'object' && 'name' in item && 'price' in item && 'duration' in item;
  });
};

const normalizeStaff = (value: unknown): ServiceStaffMemberDTO[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ServiceStaffMemberDTO => {
    return !!item && typeof item === 'object' && 'name' in item && 'role' in item && 'experience' in item && 'image' in item && 'specialties' in item;
  });
};

const toNumber = (value: unknown): number | undefined => {
  if (value === null || value === undefined) return undefined;

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }

  const raw =
    typeof value === 'string'
      ? value
      : typeof value === 'bigint'
        ? value.toString()
        : typeof value === 'object'
          ? String(value)
          : undefined;

  if (raw === undefined) return undefined;

  const match = raw
    .trim()
    .replace(',', '.')
    .match(/-?\d+(?:\.\d+)?/);

  if (!match) return undefined;

  const n = Number(match[0]);
  return Number.isFinite(n) ? n : undefined;
};

type LatLngCoords = { lat?: number; lng?: number };

const parseLatLngFromGoogleMapsUrl = (url?: string | null): LatLngCoords => {
  if (!url) return {};

  const text = String(url).replace(/%2C/gi, ',');

  const atMatch = text.match(/@(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/);
  const llMatch = text.match(/[?&]ll=(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/);
  const qMatch = text.match(/[?&](?:q|query)=(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/);
  const embedMatch = text.match(/!3d(-?\d+(?:[.,]\d+)?).*?!4d(-?\d+(?:[.,]\d+)?)/);
  const centerMatch = text.match(/[?&]center=(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/);

  const pick = atMatch ?? llMatch ?? qMatch ?? embedMatch ?? centerMatch;
  if (!pick) return {};

  const rawLat = pick[1];
  const rawLng = pick[2];

  const lat = Number(String(rawLat).replace(',', '.'));
  const lng = Number(String(rawLng).replace(',', '.'));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return {};
  if (lat < -90 || lat > 90) return {};
  if (lng < -180 || lng > 180) return {};

  return { lat, lng };
};

const mapCategoryNameToFrontendKey = (categoryName?: string): string | undefined => {
  if (!categoryName) return undefined;

  const normalized = categoryName.toLowerCase();

  if (/(sports|fitness)/.test(normalized)) return 'gym';
  if (/(beauty|wellness|spa)/.test(normalized)) return 'spa';
  if (/(hair|salon)/.test(normalized)) return 'hair-salon';
  if (/(nail)/.test(normalized)) return 'nail-salon';
  if (/(massage)/.test(normalized)) return 'massage';
  if (/(yoga)/.test(normalized)) return 'yoga';
  if (/(pilates)/.test(normalized)) return 'pilates';
  if (/(cafe|food|dining|restaurant)/.test(normalized)) return 'restaurant';

  return normalized
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || undefined;
};

const looksLikeUuid = (value: unknown): value is string => {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
};

const normalizeStringArray = async (value: unknown): Promise<string[]> => {
  if (!Array.isArray(value)) return [];

  const normalized = await Promise.all(
    value.map(async (item) => {
      const raw = String(item ?? '').trim();
      if (!raw) return '';

      if (raw.startsWith('data:image/')) {
        return uploadImageToCloudinary(raw, {
          folder: 'services',
          optimize: true,
          maxWidth: 1800,
        });
      }

      return raw;
    })
  );

  return normalized.filter((item) => item.length > 0);
};

export class ServiceService {
  private serviceRepository = AppDataSource.getRepository(Service);

  private resolveBusinessLink(business?: Business | null): { businessId?: string; locationId?: string } {
    if (!business) return {};
    return {
      businessId: business.id,
      locationId: business.locationId,
    };
  }

  private getBusinessRepository() {
    return AppDataSource.getRepository(Business);
  }

  private getCategoryRepository() {
    return AppDataSource.getRepository(Category);
  }

  private async resolveCategoryId(value: unknown): Promise<string> {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error('categoryId is required');
    }

    const raw = value.trim();
    if (looksLikeUuid(raw)) return raw;

    const direct = await this.getCategoryRepository().findOne({
      where: { id: raw },
      select: ['id'],
    });

    if (direct) return direct.id;

    const byName = await this.getCategoryRepository().findOne({
      where: { name: raw },
      select: ['id'],
    });

    if (byName) return byName.id;

    throw new Error(`Category not found for value "${raw}"`);
  }

  private async assertBusinessOwnership(service: Service, userId: string): Promise<Business> {
    const candidateBusinessId = service.businessId ?? service.locationId;

    const business = await this.getBusinessRepository().findOne({
      where: { id: candidateBusinessId, ownerId: userId },
      select: ['id', 'ownerId', 'locationId'],
    });

    if (!business) {
      const error = new Error('Access denied. You do not own this service.') as Error & { status?: number };
      error.status = 403;
      throw error;
    }

    return business;
  }

  private async normalizeServiceImages(service: Service, input: { image?: unknown; photos?: unknown; gallery?: unknown }) {
    const explicitPhotos = await normalizeStringArray(input.photos);
    const explicitGallery = await normalizeStringArray(input.gallery);

    const candidateImages = explicitPhotos.length > 0 ? explicitPhotos : explicitGallery;
    const singleImage =
      typeof input.image === 'string' && input.image.trim().length > 0
        ? input.image.trim()
        : candidateImages[0] ?? service.photos?.[0] ?? service.imageUrl ?? null;

    let resolvedSingleImage = singleImage;
    if (typeof resolvedSingleImage === 'string' && resolvedSingleImage.startsWith('data:image/')) {
      resolvedSingleImage = await uploadImageToCloudinary(resolvedSingleImage, {
        folder: 'services',
        optimize: true,
        maxWidth: 1800,
      });
    }

    const finalImages = await normalizeStringArray([
      ...(candidateImages.length > 0 ? candidateImages : []),
      ...(resolvedSingleImage ? [resolvedSingleImage] : []),
    ]);

    return {
      image: finalImages[0] ?? resolvedSingleImage ?? undefined,
      photos: finalImages.length > 0 ? finalImages : service.photos ?? [],
      gallery: finalImages.length > 0 ? finalImages : service.gallery ?? [],
    };
  }

  public mapServiceToDTO(service: Service, business?: Business | null): ServiceDetailDTO {
    const price = Number(service.price || 0);
    const duration = Number((service as any).duration ?? 60);

    const rating =
      service.reviews && service.reviews.length > 0
        ? Number(
            (
              service.reviews.reduce((sum, review) => sum + Number(review.rating), 0) /
              service.reviews.length
            ).toFixed(1),
          )
        : undefined;

    const businessParsedCoords = parseLatLngFromGoogleMapsUrl(business?.googleMapsUrl ?? null);

    const businessLat = business ? toNumber(business.latitude) ?? businessParsedCoords.lat : undefined;
    const businessLng = business ? toNumber(business.longitude) ?? businessParsedCoords.lng : undefined;

    const location = service.location
      ? {
          id: service.location.id,
          name: service.location.name,
          address: service.location.address,
          city: service.location.city,
          latitude: toNumber(service.location.latitude) ?? businessLat,
          longitude: toNumber(service.location.longitude) ?? businessLng,
        }
      : service.address || undefined;

    const category = mapCategoryNameToFrontendKey(service.category?.name);

    return {
      id: service.id,
      name: service.name,
      title: service.name,
      description: service.description || undefined,
      price,
      duration,
      categoryId: service.categoryId,
      category,
      locationId: service.locationId,
      location,
      address: service.address || service.location?.address || undefined,
      image: service.photos?.[0],
      imageUrl: service.photos?.[0],
      coverImage: service.photos?.[0],
      photo: service.photos?.[0],
      thumbnail: service.photos?.[0],
      photos: service.photos || [],
      amenities: service.amenities || [],
      workingHours: service.workingHours,
      gallery: service.gallery || service.photos || [],
      packages: normalizePackages(service.packages),
      staff: normalizeStaff(service.staff),
      phone: service.phone || undefined,
      status: service.isApproved ? 'active' : 'pending',
      lat: toNumber(service.location?.latitude) ?? businessLat,
      lng: toNumber(service.location?.longitude) ?? businessLng,
      reviews: service.reviews?.map((review) => ({
        id: review.id,
        userId: review.userId,
        serviceId: review.serviceId,
        rating: Number(review.rating),
        comment: review.comment || undefined,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        user: review.user
          ? {
              id: review.user.id,
              name: review.user.name,
              email: review.user.email,
              phone: review.user.phone || undefined,
              avatar: review.user.avatar || undefined,
              role: review.user.role,
              createdAt: review.user.createdAt,
              updatedAt: review.user.updatedAt,
            }
          : undefined,
      })),
      isApproved: service.isApproved,
      createdAt: service.createdAt,
      updatedAt: service.updatedAt,
      rating,
      reviewsCount: service.reviews?.length || 0,
      bookingCount: service.bookings?.length || 0,
      businessId: this.resolveBusinessLink(business).businessId ?? service.businessId ?? service.locationId,
    };
  }

  async getServiceById(serviceId: string): Promise<ServiceDetailDTO> {
    const service = await this.serviceRepository.findOne({
      where: { id: serviceId, isApproved: true },
      relations: ['category', 'location', 'reviews', 'reviews.user', 'bookings'],
    });

    if (!service) {
      throw new Error('Service not found');
    }

    return this.mapServiceToDTO(service);
  }

  async updateService(serviceId: string, userId: string, updates: Record<string, unknown>): Promise<ServiceDetailDTO> {
    const service = await this.serviceRepository.findOne({
      where: { id: serviceId },
      relations: ['category', 'location', 'reviews', 'reviews.user', 'bookings'],
    });

    if (!service) {
      const error = new Error('Service not found') as Error & { status?: number };
      error.status = 404;
      throw error;
    }

    const business = await this.assertBusinessOwnership(service, userId);

    if (typeof updates.name === 'string' && updates.name.trim().length > 0) {
      service.name = updates.name.trim();
    }

    if (typeof updates.description === 'string') {
      service.description = updates.description.trim();
    }

    if (updates.categoryId !== undefined) {
      service.categoryId = await this.resolveCategoryId(updates.categoryId);
    }

    if (updates.price !== undefined) {
      const price = Number(updates.price);
      if (!Number.isFinite(price) || price < 0) {
        throw new Error('Price must be a valid positive number');
      }
      service.price = price.toFixed(2);
    }

    if (updates.duration !== undefined) {
      const duration = Number(updates.duration);
      if (!Number.isFinite(duration) || !Number.isInteger(duration) || duration < 15) {
        throw new Error('Duration must be a positive integer (min 15 minutes)');
      }
      service.duration = duration;
    }

    if (updates.address !== undefined) {
      service.address = String(updates.address).trim();
    }

    if (updates.phone !== undefined) {
      service.phone = updates.phone === null ? null : String(updates.phone).trim();
    }

    if (updates.workingHours !== undefined) {
      service.workingHours = updates.workingHours as Service['workingHours'];
    }

    if (updates.amenities !== undefined) {
      service.amenities = Array.isArray(updates.amenities) ? updates.amenities.map((item) => String(item).trim()).filter(Boolean) : [];
    }

    const images = await this.normalizeServiceImages(service, {
      image: updates.image,
      photos: updates.photos,
      gallery: updates.gallery,
    });

    service.imageUrl = typeof images.image === 'string' ? images.image : null;
    service.coverImage = typeof images.image === 'string' ? images.image : null;
    service.photo = typeof images.image === 'string' ? images.image : null;
    service.photos = Array.isArray(images.photos) ? images.photos : [];
    service.gallery = Array.isArray(images.gallery) ? images.gallery : [];

    service.isApproved = false;
    service.approvedAt = null;
    service.approvedBy = null;

    const saved = await this.serviceRepository.save(service);
    return this.mapServiceToDTO(saved, business);
  }

  async deleteService(serviceId: string, userId: string): Promise<void> {
    const service = await this.serviceRepository.findOne({
      where: { id: serviceId },
      relations: ['location'],
    });

    if (!service) {
      const error = new Error('Service not found') as Error & { status?: number };
      error.status = 404;
      throw error;
    }

    await this.assertBusinessOwnership(service, userId);
    await this.serviceRepository.delete({ id: serviceId });
  }

  async getServices(
    businessId?: string,
    options?: { includeUnapproved?: boolean },
  ): Promise<ServiceDetailDTO[]> {
    const includeUnapproved = options?.includeUnapproved === true;
    const businessRepo = AppDataSource.getRepository(Business);

    let businessIdsToMatch: string[] = [];
    let locationIdsToMatch: string[] = [];

    if (businessId) {
      const linkedBusiness = await businessRepo
        .createQueryBuilder('b')
        .where('b.id = :businessId OR b.locationId = :businessId', { businessId })
        .getOne();

      if (linkedBusiness) {
        businessIdsToMatch = [linkedBusiness.id];
        locationIdsToMatch = [linkedBusiness.locationId];
      } else {
        businessIdsToMatch = [businessId];
        locationIdsToMatch = [businessId];
      }
    }

    const queryBuilder = this.serviceRepository
      .createQueryBuilder('service')
      .leftJoinAndSelect('service.category', 'category')
      .leftJoinAndSelect('service.location', 'location')
      .leftJoinAndSelect('service.reviews', 'reviews')
      .leftJoinAndSelect('reviews.user', 'user')
      .leftJoinAndSelect('service.bookings', 'bookings')
      .orderBy('service.createdAt', 'DESC');

    if (!includeUnapproved) {
      queryBuilder.where('service.isApproved = :approved', { approved: true });
    }

    if (businessId) {
      queryBuilder.andWhere(
        '(service.businessId IN (:...businessIds) OR service.locationId IN (:...locationIds))',
        {
          businessIds: businessIdsToMatch,
          locationIds: locationIdsToMatch,
        },
      );
    }

    const services = await queryBuilder.getMany();

    const candidateIds = services
      .flatMap((service) => [service.businessId, service.locationId])
      .filter((id): id is string => typeof id === 'string' && id.trim().length > 0);

    const uniqueCandidateIds = Array.from(new Set(candidateIds));

    const businessesById = new Map<string, Business>();
    const businessesByLocationId = new Map<string, Business>();

    if (uniqueCandidateIds.length > 0) {
      const businesses = await businessRepo
        .createQueryBuilder('b')
        .where('b.id IN (:...ids) OR b.locationId IN (:...ids)', { ids: uniqueCandidateIds })
        .getMany();

      for (const b of businesses) {
        businessesById.set(b.id, b);
        businessesByLocationId.set(b.locationId, b);
      }
    }

    return services.map((s) => {
      const business =
        (s.businessId ? businessesById.get(s.businessId) : undefined) ??
        businessesByLocationId.get(s.locationId) ??
        (s.locationId ? businessesById.get(s.locationId) : undefined);

      return this.mapServiceToDTO(s, business);
    });
  }
}
