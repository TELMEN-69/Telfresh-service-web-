import { In } from 'typeorm';
import { AppDataSource } from '../../data-source';
import { Favorite } from '../entities/Favorite';
import { User } from '../entities/User';
import { Service } from '../entities/Service';
import { Business } from '../entities/Business';
import { CustomerFollowing } from '../entities/CustomerFollowing';
import { UserActivity } from '../entities/UserActivity';
import { ServiceService, ServiceDetailDTO } from './ServiceService';

type FavoriteServiceItem = {
  id: string;
  type: 'service';
  serviceId: string;
  service: ServiceDetailDTO;
  createdAt: Date;
};

type FavoriteBusinessItem = {
  id: string;
  type: 'business';
  businessId: string;
  business: {
    id: string;
    ownerId: string;
    name: string;
    description?: string | null;
    category: string;
    address: string;
    city: string;
    phone?: string | null;
    imageUrl?: string | null;
    serviceCount: number;
    ratingAvg?: number;
    reviewsCountTotal: number;
    createdAt?: Date;
    updatedAt?: Date;
  };
  createdAt: Date;
};

export type FavoriteListItem = FavoriteServiceItem | FavoriteBusinessItem;

/**
 * Favorite Service
 * Handles user favorites functionality for services and business follow lists.
 */
export class FavoriteService {
  private favoriteRepository = AppDataSource.getRepository(Favorite);
  private customerFollowingRepository = AppDataSource.getRepository(CustomerFollowing);
  private userRepository = AppDataSource.getRepository(User);
  private serviceRepository = AppDataSource.getRepository(Service);
  private businessRepository = AppDataSource.getRepository(Business);
  private activityRepository = AppDataSource.getRepository(UserActivity);
  private serviceService = new ServiceService();

  private async assertUserOrThrow(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId }, select: ['id', 'email', 'role'] });
    if (!user) {
      const err: Error & { status?: number } = new Error('User not found');
      err.status = 401;
      throw err;
    }
    return user;
  }

  private async assertCustomerOrThrow(userId: string): Promise<User> {
    const user = await this.assertUserOrThrow(userId);
    if (user.role !== 'user') {
      const err: Error & { status?: number } = new Error('Access denied. Only customers can follow businesses.');
      err.status = 403;
      throw err;
    }
    return user;
  }

  /**
   * Add service to user's favorites
   */
  async addFavorite(userId: string, serviceId: string) {
    await this.assertUserOrThrow(userId);

    const service = await this.serviceRepository.findOne({ where: { id: serviceId } });
    if (!service) throw new Error('Service not found');

    if (!service.isApproved) {
      throw new Error('Service is not approved');
    }

    const existing = await this.favoriteRepository.findOne({
      where: { userId, serviceId },
    });

    if (existing) {
      throw new Error('Service already in favorites');
    }

    const favorite = this.favoriteRepository.create({ userId, serviceId });
    await this.favoriteRepository.save(favorite);

    await this.activityRepository.save({
      userId,
      action: 'favorite',
      entityType: 'service',
      entityId: serviceId,
    });

    await this.activityRepository.save({
      userId,
      action: 'favorite',
      entityType: 'category',
      entityId: service.categoryId,
    });

    return favorite;
  }

  /**
   * Remove service from user's favorites
   */
  async removeFavorite(userId: string, serviceId: string) {
    await this.assertUserOrThrow(userId);

    const favorite = await this.favoriteRepository.findOne({
      where: { userId, serviceId },
    });

    if (!favorite) {
      throw new Error('Favorite not found');
    }

    await this.favoriteRepository.remove(favorite);

    await this.activityRepository.save({
      userId,
      action: 'unfavorite',
      entityType: 'service',
      entityId: serviceId,
    });

    return { message: 'Favorite removed successfully' };
  }

  /**
   * Add business follow to the user's saved businesses list.
   * This uses the dedicated CustomerFollowing table instead of the service favorite table.
   */
  async addBusinessFavorite(userId: string, businessId: string) {
    await this.assertCustomerOrThrow(userId);

    const business = await this.businessRepository.findOne({
      where: [{ id: businessId }, { locationId: businessId }],
      select: ['id'],
    });

    if (!business) {
      throw new Error('Business not found');
    }

    const existing = await this.customerFollowingRepository.findOne({
      where: { customerId: userId, businessId: business.id },
    });

    if (existing) {
      return existing;
    }

    const follow = this.customerFollowingRepository.create({
      customerId: userId,
      businessId: business.id,
    });

    return this.customerFollowingRepository.save(follow);
  }

  async removeBusinessFavorite(userId: string, businessId: string) {
    await this.assertCustomerOrThrow(userId);

    const business = await this.businessRepository.findOne({
      where: [{ id: businessId }, { locationId: businessId }],
      select: ['id'],
    });

    if (!business) {
      throw new Error('Business not found');
    }

    await this.customerFollowingRepository.delete({ customerId: userId, businessId: business.id });
    return { message: 'Business unfollowed successfully' };
  }

  async isFollowingBusiness(userId: string, businessId: string): Promise<boolean> {
    const business = await this.businessRepository.findOne({
      where: [{ id: businessId }, { locationId: businessId }],
      select: ['id'],
    });

    if (!business) {
      return false;
    }

    const existing = await this.customerFollowingRepository.findOne({
      where: { customerId: userId, businessId: business.id },
    });

    return !!existing;
  }

  private async buildBusinessFavoriteItem(
    follow: CustomerFollowing,
    business: Business,
  ): Promise<FavoriteBusinessItem> {
    const services = await this.serviceService.getServices(business.id, { includeUnapproved: false });

    const ratingValues = services
      .map((service) => (typeof service.rating === 'number' ? service.rating : null))
      .filter((value): value is number => value != null);

    const ratingAvg =
      ratingValues.length > 0
        ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length
        : undefined;

    const reviewsCountTotal = services.reduce(
      (sum, service) => sum + (typeof service.reviewsCount === 'number' ? service.reviewsCount : 0),
      0,
    );

    return {
      id: follow.id,
      type: 'business',
      businessId: business.id,
      createdAt: follow.followedAt,
      business: {
        id: business.id,
        ownerId: business.ownerId,
        name: business.name,
        description: business.description ?? null,
        category: (business.category ?? 'business').toString().toLowerCase(),
        address: business.address,
        city: business.city,
        phone: business.phone ?? null,
        imageUrl: business.imageUrl ?? services[0]?.thumbnail ?? services[0]?.imageUrl ?? null,
        serviceCount: services.length,
        ratingAvg,
        reviewsCountTotal,
        createdAt: business.createdAt,
        updatedAt: business.updatedAt,
      },
    };
  }

  /**
   * Get user's favorite services
   * Returns frontend ServiceDetailDTO[] (not the raw Favorite wrapper)
   */
  async getUserFavorites(userId: string) {
    await this.assertUserOrThrow(userId);

    const favorites = await this.favoriteRepository.find({
      where: { userId },
      relations: [
        'service',
        'service.category',
        'service.location',
        'service.reviews',
        'service.reviews.user',
        'service.bookings',
      ],
      order: { createdAt: 'DESC' },
    });

    return favorites
      .filter((fav) => fav.service?.isApproved)
      .map((fav) => this.serviceService.mapServiceToDTO(fav.service, null));
  }

  /**
   * Get the current user's full favorites list (services + followed businesses).
   */
  async getMyFavorites(userId: string): Promise<{ favorites: FavoriteListItem[]; count: number; serviceCount: number; businessCount: number }> {
    await this.assertUserOrThrow(userId);

    const serviceFavorites = await this.favoriteRepository.find({
      where: { userId },
      relations: [
        'service',
        'service.category',
        'service.location',
        'service.reviews',
        'service.reviews.user',
        'service.bookings',
      ],
      order: { createdAt: 'DESC' },
    });

    const serviceItems: FavoriteServiceItem[] = serviceFavorites
      .filter((fav) => fav.service?.isApproved)
      .map((fav) => ({
        id: fav.id,
        type: 'service',
        serviceId: fav.serviceId,
        service: this.serviceService.mapServiceToDTO(fav.service, null),
        createdAt: fav.createdAt,
      }));

    const follows = await this.customerFollowingRepository.find({
      where: { customerId: userId },
      order: { followedAt: 'DESC' },
    });

    const businessIds = Array.from(
      new Set(
        follows
          .map((follow) => follow.businessId)
          .filter((value): value is string => typeof value === 'string' && value.trim().length > 0),
      ),
    );

    const businesses = businessIds.length
      ? await this.businessRepository.find({
          where: [{ id: In(businessIds) }, { locationId: In(businessIds) }],
          order: { createdAt: 'DESC' },
        })
      : [];

    const businessesById = new Map<string, Business>();
    const businessesByLocationId = new Map<string, Business>();

    for (const business of businesses) {
      businessesById.set(business.id, business);
      businessesByLocationId.set(business.locationId, business);
    }

    const businessItems = await Promise.all(
      follows.map(async (follow) => {
        const business =
          businessesById.get(follow.businessId) ??
          businessesByLocationId.get(follow.businessId);

        if (!business) return null;
        return this.buildBusinessFavoriteItem(follow, business);
      }),
    );

    const resolvedBusinessItems = businessItems.filter((item): item is FavoriteBusinessItem => item !== null);

    const favorites = [...serviceItems, ...resolvedBusinessItems].sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    );

    return {
      favorites,
      count: favorites.length,
      serviceCount: serviceItems.length,
      businessCount: resolvedBusinessItems.length,
    };
  }

  /**
   * Check if service is favorited by user
   */
  async isFavorited(userId: string, serviceId: string): Promise<boolean> {
    const favorite = await this.favoriteRepository.findOne({
      where: { userId, serviceId },
    });
    return !!favorite;
  }
}
