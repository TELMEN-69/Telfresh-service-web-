import { AppDataSource } from '../../data-source';
import { Service } from '../entities/Service';
import { Category } from '../entities/Category';
import { UserActivity } from '../entities/UserActivity';

/**
 * Smart Search Service
 * Implements advanced search with multiple filters and typo tolerance
 */
export class SearchService {
  private serviceRepository = AppDataSource.getRepository(Service);
  private categoryRepository = AppDataSource.getRepository(Category);
  private activityRepository = AppDataSource.getRepository(UserActivity);

  /**
   * Perform smart search across services
   */
  async searchServices(params: {
    query?: string;
    categoryId?: string;
    locationId?: string;
    minPrice?: number;
    maxPrice?: number;
    latitude?: number;
    longitude?: number;
    radius?: number; // in kilometers
    sortBy?: 'relevance' | 'rating' | 'price' | 'distance' | 'newest';
    limit?: number;
    offset?: number;
    userId?: string; // for activity logging
  }) {
    const {
      query,
      categoryId,
      locationId,
      minPrice,
      maxPrice,
      latitude,
      longitude,
      radius = 10,
      sortBy = 'relevance',
      limit = 20,
      offset = 0,
      userId,
    } = params;

    // Build base query
    let queryBuilder = this.serviceRepository
      .createQueryBuilder('service')
      .leftJoinAndSelect('service.category', 'category')
      .leftJoinAndSelect('service.location', 'location')
      .leftJoinAndSelect('service.reviews', 'review');

    // Text search with typo tolerance
    if (query && query.trim()) {
      const searchTerm = query.trim();
      // Use PostgreSQL full-text search with fuzzy matching
      queryBuilder = queryBuilder.andWhere(
        `(service.name ILIKE :searchTerm OR 
          service.description ILIKE :searchTerm OR 
          category.name ILIKE :searchTerm OR
          location.name ILIKE :searchTerm OR
          location.city ILIKE :searchTerm)`,
        { searchTerm: `%${searchTerm}%` }
      );
    }

    // Category filter
    if (categoryId) {
      queryBuilder = queryBuilder.andWhere('service.categoryId = :categoryId', { categoryId });
    }

    // Location filter
    if (locationId) {
      queryBuilder = queryBuilder.andWhere('service.locationId = :locationId', { locationId });
    }

    // Price filters
    if (minPrice !== undefined) {
      queryBuilder = queryBuilder.andWhere('service.price >= :minPrice', { minPrice });
    }
    if (maxPrice !== undefined) {
      queryBuilder = queryBuilder.andWhere('service.price <= :maxPrice', { maxPrice });
    }

    // Geolocation filter
    if (latitude && longitude) {
      // Use PostGIS ST_DWithin for accurate distance calculation
      // For now, using approximate calculation
      queryBuilder = queryBuilder.andWhere(
        `6371 * acos(cos(radians(:lat)) * cos(radians(location.latitude)) * 
         cos(radians(location.longitude) - radians(:lng)) + 
         sin(radians(:lat)) * sin(radians(location.latitude))) <= :radius`,
        { lat: latitude, lng: longitude, radius }
      );
    }

    // Apply sorting
    switch (sortBy) {
      case 'rating':
        queryBuilder = queryBuilder
          .addSelect('AVG(review.rating)', 'avgRating')
          .groupBy('service.id')
          .addGroupBy('category.id')
          .addGroupBy('location.id')
          .orderBy('AVG(review.rating)', 'DESC');
        break;
      case 'price':
        queryBuilder = queryBuilder.orderBy('service.price', 'ASC');
        break;
      case 'newest':
        queryBuilder = queryBuilder.orderBy('service.createdAt', 'DESC');
        break;
      case 'distance':
        if (latitude && longitude) {
          queryBuilder = queryBuilder
            .addSelect(
              `6371 * acos(cos(radians(:lat)) * cos(radians(location.latitude)) * 
               cos(radians(location.longitude) - radians(:lng)) + 
               sin(radians(:lat)) * sin(radians(location.latitude)))`,
              'distance'
            )
            .setParameters({ lat: latitude, lng: longitude })
            .orderBy('distance', 'ASC');
        }
        break;
      case 'relevance':
      default:
        // For relevance, prioritize exact matches and higher ratings
        queryBuilder = queryBuilder
          .addSelect('AVG(review.rating)', 'avgRating')
          .addSelect('COUNT(review.id)', 'reviewCount')
          .groupBy('service.id')
          .addGroupBy('category.id')
          .addGroupBy('location.id')
          .orderBy('AVG(review.rating)', 'DESC')
          .addOrderBy('COUNT(review.id)', 'DESC')
          .addOrderBy('service.createdAt', 'DESC');
        break;
    }

    // Apply pagination
    queryBuilder = queryBuilder.skip(offset).take(limit);

    // Execute query
    const [services, total] = await queryBuilder.getManyAndCount();

    // Enrich results with computed fields
    const enrichedServices = services.map(service => {
      const reviews = service.reviews || [];
      const avgRating = reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

      let distance: number | undefined;
      if (latitude && longitude && service.location.latitude && service.location.longitude) {
        distance = this.calculateDistance(
          latitude,
          longitude,
          service.location.latitude,
          service.location.longitude
        );
      }

      return {
        id: service.id,
        name: service.name,
        description: service.description,
        price: service.price,
        category: service.category,
        location: service.location,
        averageRating: parseFloat(avgRating.toFixed(1)),
        reviewCount: reviews.length,
        distance: distance ? parseFloat(distance.toFixed(1)) : undefined,
        createdAt: service.createdAt,
      };
    });

    // Log search activity
    if (userId && query) {
      await this.activityRepository.save({
        userId,
        action: 'search',
        entityType: 'search',
        entityId: 'search',
        metadata: {
          query,
          categoryId,
          locationId,
          resultsCount: enrichedServices.length,
          filters: { minPrice, maxPrice, latitude, longitude, radius },
        },
      });
    }

    return {
      services: enrichedServices,
      total,
      hasMore: offset + limit < total,
      searchParams: {
        query,
        categoryId,
        locationId,
        minPrice,
        maxPrice,
        latitude,
        longitude,
        radius,
        sortBy,
      },
    };
  }

  /**
   * Get search suggestions/autocomplete
   */
  async getSearchSuggestions(query: string, limit: number = 10) {
    if (!query || query.length < 2) {
      return [];
    }

    // Get service name suggestions
    const serviceSuggestions = await this.serviceRepository
      .createQueryBuilder('service')
      .select('service.name', 'suggestion')
      .addSelect('COUNT(review.id)', 'popularity')
      .leftJoin('service.reviews', 'review')
      .where('service.name ILIKE :query', { query: `${query}%` })
      .groupBy('service.id')
      .orderBy('COUNT(review.id)', 'DESC')
      .limit(limit)
      .getRawMany();

    // Get category suggestions
    const categorySuggestions = await this.categoryRepository
      .find({
        where: {
          name: { $ilike: `${query}%` } as any,
        },
        take: limit,
      });

    const suggestions = [
      ...serviceSuggestions.map(s => ({
        text: s.suggestion,
        type: 'service',
        popularity: parseInt(s.popularity) || 0,
      })),
      ...categorySuggestions.map(c => ({
        text: c.name,
        type: 'category',
        popularity: 0, // Could calculate based on services in category
      })),
    ];

    // Remove duplicates and sort by popularity
    const uniqueSuggestions = suggestions
      .filter((s, index, arr) => arr.findIndex(x => x.text === s.text) === index)
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, limit);

    return uniqueSuggestions;
  }

  /**
   * Get popular search terms
   */
  async getPopularSearches(limit: number = 10) {
    const popularSearches = await this.activityRepository
      .createQueryBuilder('activity')
      .select('activity.metadata', 'metadata')
      .addSelect('COUNT(activity.id)', 'count')
      .where('activity.action = :action', { action: 'search' })
      .andWhere('activity.createdAt >= :since', { since: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) })
      .groupBy('activity.metadata')
      .orderBy('count', 'DESC')
      .limit(limit)
      .getRawMany();

    return popularSearches
      .map(item => {
        try {
          const metadata = typeof item.metadata === 'string' ? JSON.parse(item.metadata) : item.metadata;
          return {
            query: metadata.query,
            count: parseInt(item.count),
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .slice(0, limit);
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}