import { AppDataSource } from '../../data-source';
import { In, MoreThanOrEqual } from 'typeorm';
import { User } from '../entities/User';
import { Review } from '../entities/Review';
import { UserInterest } from '../entities/UserInterest';
import { Service } from '../entities/Service';
import { Favorite } from '../entities/Favorite';
import { CustomerFollowing } from '../entities/CustomerFollowing';
import { UserActivity } from '../entities/UserActivity';
import { RecommendationLog } from '../entities/RecommendationLog';

/**
 * Enhanced Recommendation Service
 * Hybrid recommendation system combining multiple algorithms:
 * - Content-based filtering (user interests)
 * - Popularity-based filtering (trending services)
 * - Collaborative filtering (user activity patterns)
 * - Location-based recommendations
 */
export class RecommendationService {
  private userRepository = AppDataSource.getRepository(User);
  private reviewRepository = AppDataSource.getRepository(Review);
  private userInterestRepository = AppDataSource.getRepository(UserInterest);
  private serviceRepository = AppDataSource.getRepository(Service);
  private favoriteRepository = AppDataSource.getRepository(Favorite);
  private customerFollowingRepository = AppDataSource.getRepository(CustomerFollowing);
  private activityRepository = AppDataSource.getRepository(UserActivity);
  private recommendationLogRepository = AppDataSource.getRepository(RecommendationLog);

  // Scoring weights for hybrid algorithm
  private readonly SCORES = {
    INTEREST_MATCH: 5,
    LOCATION_PROXIMITY: 3,
    RATING_BONUS: 2,
    TRENDING_BONUS: 2,
    FAVORITE_BUSINESS_BONUS: 2,
    RECENT_ACTIVITY: 1,
  };

  private readonly SCORE_MAX =
    this.SCORES.INTEREST_MATCH +
    this.SCORES.LOCATION_PROXIMITY +
    this.SCORES.RATING_BONUS +
    this.SCORES.TRENDING_BONUS +
    this.SCORES.FAVORITE_BUSINESS_BONUS +
    this.SCORES.RECENT_ACTIVITY;

  private getServiceImageUrl(service: Service): string | null {
    const images = [service.imageUrl, service.coverImage, service.photo, ...(service.photos ?? [])]
      .map((value) => (typeof value === 'string' ? value.trim() : ''))
      .filter((value) => value.length > 0);

    return images[0] ?? null;
  }

  private getServiceBusinessName(service: Service): string {
    return (
      service.location?.name?.trim() ||
      service.address?.trim() ||
      service.name?.trim() ||
      'Үйлчилгээ'
    );
  }

  private buildReasonLabel(parts: string[]): string {
    if (parts.length === 0) return 'Танд тохирсон үйлчилгээ';
    return parts[0]!;
  }

  private getLocationProximityScore(distanceKm: number): number {
    if (distanceKm <= 1) return this.SCORES.LOCATION_PROXIMITY;
    if (distanceKm <= 3) return 2;
    if (distanceKm <= 5) return 1;
    return 0;
  }

  private buildRecommendationItem(params: {
    service: Service;
    score: number;
    breakdown: {
      interest: number;
      activity: number;
      location: number;
      rating: number;
      trending: number;
      favoriteBusinessBonus: number;
    };
    reasons: string[];
    avgRating: number;
    reviewCount: number;
    favoriteCount: number;
  }) {
    const { service, score, breakdown, reasons, avgRating, reviewCount, favoriteCount } = params;

    return {
      id: service.id,
      serviceId: service.id,
      name: this.normalizeServiceName(service.name),
      description: this.normalizeServiceDescription(service.description),
      price: Number(service.price || 0),
      category: {
        ...(service.category as any),
        id: service.category?.id ?? service.categoryId,
        name: this.translateCategoryName(service.category?.name),
      },
      categoryName: this.translateCategoryName(service.category?.name),
      businessName: this.getServiceBusinessName(service),
      imageUrl: this.getServiceImageUrl(service),
      location: service.location,
      rating: Number(avgRating.toFixed(1)),
      score,
      scoreMax: this.SCORE_MAX,
      reason: this.buildReasonLabel(reasons),
      breakdown,
      reasons,
      averageRating: avgRating.toFixed(1),
      reviewCount,
      favoriteCount,
    };
  }

  // In-memory cache for trendingServiceIds to reduce DB load
  // NOTE: Must be instance-level (not static) so tests/multiple service instances don't leak cache.
  private trendingServiceIdsCache: { ids: string[]; cachedAt: number } | null = null;
  private readonly TRENDING_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

  private translateCategoryName(categoryName?: string | null): string {
    if (!categoryName) return categoryName ?? '';
    const normalized = categoryName.trim().toLowerCase();

    const map: Record<string, string> = {
      'sports & fitness': 'Биеийн тамир',
      'beauty & wellness': 'Гоо сайхан ба wellness',
      'hair salons': 'Үс засалт',
      'nail studios': 'Хумс',
      'massage therapy': 'Массаж',
      'yoga & mindfulness': 'Иог ба mindfulness',
    };

    return map[normalized] ?? categoryName;
  }

  private normalizeServiceName(serviceName?: string | null): string {
    if (!serviceName) return serviceName ?? '';
    const trimmed = serviceName.trim();

    if (/month duration service/i.test(trimmed)) return 'Сарын үйлчилгээ';

    if (/buzz cut/i.test(trimmed)) return 'Эрэгтэй богино үс засалт';

    if (/premium fitness gym/i.test(trimmed)) return 'Премиум фитнес төв';
    if (/relax spa center/i.test(trimmed)) return 'Амралтын спа төв';
    if (/elegant salon/i.test(trimmed)) return 'Гоёмсог салон';
    if (/power gym pro/i.test(trimmed)) return 'Пауэр фитнес төв';
    if (/tranquil oasis spa/i.test(trimmed)) return 'Тайван оазис спа';
    if (/beauty bliss salon/i.test(trimmed)) return 'Гоо сайхны салон';

    return trimmed;
  }

  private normalizeServiceDescription(serviceDescription?: string | null): string | null | undefined {
    if (serviceDescription === null || serviceDescription === undefined) return serviceDescription;
    const trimmed = serviceDescription.trim();
    const lower = trimmed.toLowerCase();

    if (lower.includes('month-duration service') || /month[- ]duration service/i.test(lower)) {
      return trimmed.replace(/month[- ]duration service/ig, 'сарын үйлчилгээ');
    }

    if (lower.includes('buzz cut')) {
      return trimmed.replace(/buzz cut/ig, 'богино үс засалт');
    }

    if (lower.includes('state-of-the-art gym')) {
      return 'Орчин үеийн тоног төхөөрөмжтэй, мэргэжлийн дасгалжуулагчтай фитнес төв';
    }
    if (lower.includes('luxurious spa treatments')) {
      return 'Төгс амралт, wellness-д зориулсан тансаг спа эмчилгээ';
    }
    if (lower.includes('professional hair and beauty services')) {
      return 'Мэргэжлийн үс ба гоо сайхны үйлчилгээ, туршлагатай стилистүүд';
    }
    if (lower.includes('high-intensity training facility')) {
      return 'Өндөр эрчимтэй сургалт, хувийн дасгалжуулалттай төв';
    }
    if (lower.includes('holistic wellness center')) {
      return 'Уламжлалт ба орчин үеийн эмчилгээтэй holistic wellness төв';
    }
    if (lower.includes('complete beauty salon')) {
      return 'Макияж, хумс болон үс зэрэг бүрэн үйлчилгээтэй гоо сайхны салон';
    }

    return serviceDescription;
  }

  private async getExplicitInterestCategoryIds(userId: string): Promise<string[]> {
    const interests = await this.userInterestRepository.find({
      where: { userId },
      select: ['categoryId'],
      order: { createdAt: 'ASC' },
    });

    return Array.from(
      new Set(
        interests
          .map((interest) => interest.categoryId)
          .filter((categoryId): categoryId is string => typeof categoryId === 'string' && categoryId.trim().length > 0)
      )
    );
  }

  private async getTrendingServiceIdsCached(since: Date): Promise<string[]> {
    const cache = this.trendingServiceIdsCache;
    const now = Date.now();

    if (cache && now - cache.cachedAt < this.TRENDING_CACHE_TTL_MS) {
      return cache.ids;
    }

    const ids = await this.getTrendingServiceIds(since);
    this.trendingServiceIdsCache = { ids, cachedAt: now };
    return ids;
  }

  /**
   * Greedy re-ranking to keep category diversity.
   * - Picks top candidates by score
   * - Limits max services per category (default: 2)
   * - If still not enough results, fills remaining regardless of category
   */
  private selectDiverseCandidates(candidates: any[], limit: number, maxPerCategory: number = 2): any[] {
    if (limit <= 0) return [];
    if (candidates.length <= limit) return candidates.slice(0, limit);

    const selected: any[] = [];
    const usedServiceIds = new Set<string>();
    const counts: Record<string, number> = {};

    const getCategoryId = (candidate: any): string | undefined =>
      candidate?.service?.categoryId ?? candidate?.service?.category?.id;

    for (const candidate of candidates) {
      if (selected.length >= limit) break;

      const serviceId: string | undefined = candidate?.service?.id;
      if (serviceId && usedServiceIds.has(serviceId)) continue;

      const categoryId = getCategoryId(candidate);

      // If category is missing, always allow
      if (!categoryId) {
        selected.push(candidate);
        if (serviceId) usedServiceIds.add(serviceId);
        continue;
      }

      const used = counts[categoryId] ?? 0;
      if (used >= maxPerCategory) continue;

      selected.push(candidate);
      counts[categoryId] = used + 1;
      if (serviceId) usedServiceIds.add(serviceId);
    }

    // Fill remaining slots without category constraint
    if (selected.length < limit) {
      for (const candidate of candidates) {
        if (selected.length >= limit) break;

        const serviceId: string | undefined = candidate?.service?.id;
        if (serviceId && usedServiceIds.has(serviceId)) continue;

        selected.push(candidate);
        if (serviceId) usedServiceIds.add(serviceId);
      }
    }

    return selected;
  }

  /**
   * Get personalized service recommendations using hybrid algorithm
   * @param userId - The user ID requesting recommendations
   * @param userLocation - Optional user location for proximity scoring
   * @param limit - Maximum number of recommendations to return (default: 10)
   * @returns Array of recommended services with scores and reasons
   */
  async getRecommendations(
    userId: string,
    userLocation?: { latitude: number; longitude: number },
    limit: number = 10
  ) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id'],
    });

    if (!user) {
      throw new Error('User not found');
    }

    const interestedCategoryIds = await this.getExplicitInterestCategoryIds(userId);

    const followedBusinesses = await this.customerFollowingRepository.find({
      where: { customerId: userId },
      select: ['businessId'],
    });
    const followedBusinessIdSet = new Set(
      followedBusinesses
        .map((item) => item.businessId)
        .filter((businessId): businessId is string => typeof businessId === 'string' && businessId.trim().length > 0)
    );

    // Get user's recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivities = await this.activityRepository.find({
      where: {
        userId,
        createdAt: MoreThanOrEqual(thirtyDaysAgo),
      },
    });

    // Get trending services (most viewed/booked in last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trendingServiceIds = await this.getTrendingServiceIdsCached(sevenDaysAgo);

    if (interestedCategoryIds.length === 0 && recentActivities.length === 0 && !userLocation) {
      return this.getColdStartRecommendations(userId, limit, trendingServiceIds);
    }

    // Get all services with their stats in batches to avoid loading everything into memory
    const scoredServices: any[] = [];
    const batchSize = 100;
    let skip = 0;

    while (true) {
      const servicesBatch = await this.serviceRepository.find({
        where: { isApproved: true },
        relations: ['category', 'location', 'reviews', 'favorites'],
        skip,
        take: batchSize,
      });

      if (servicesBatch.length === 0) {
        break;
      }

      const batchScores = await Promise.all(
        servicesBatch.map(async (service) => {
          let score = 0;
          const reasons: string[] = [];
          const breakdown = {
            interest: 0,
            activity: 0,
            location: 0,
            rating: 0,
            trending: 0,
            favoriteBusinessBonus: 0,
          };

          if (interestedCategoryIds.includes(service.categoryId)) {
            breakdown.interest = this.SCORES.INTEREST_MATCH;
            score += breakdown.interest;
            reasons.push('Таны сонгосон сонирхолд тохирсон');
          }

          if (
            userLocation &&
            service.location?.latitude !== null &&
            service.location?.latitude !== undefined &&
            service.location?.longitude !== null &&
            service.location?.longitude !== undefined
          ) {
            const distance = this.calculateDistance(
              userLocation.latitude,
              userLocation.longitude,
              Number(service.location.latitude),
              Number(service.location.longitude)
            );

            const locationScore = this.getLocationProximityScore(distance);
            if (locationScore > 0) {
              breakdown.location = locationScore;
              score += locationScore;
              reasons.push(`Ойролцоо байршилтай (${distance.toFixed(1)} км)`);
            }
          }

          const avgRating =
            service.reviews.length > 0
              ? service.reviews.reduce((sum, r) => sum + Number(r.rating), 0) / service.reviews.length
              : 0;

          if (avgRating >= 4.5) {
            breakdown.rating = this.SCORES.RATING_BONUS;
            score += breakdown.rating;
            reasons.push(`Өндөр үнэлгээтэй (${avgRating.toFixed(1)}⭐)`);
          }

          if (trendingServiceIds.includes(service.id)) {
            breakdown.trending = this.SCORES.TRENDING_BONUS;
            score += breakdown.trending;
            reasons.push('Сүүлийн үед тренд болж байна');
          }

          const serviceBusinessId = service.businessId ?? service.locationId;
          if (serviceBusinessId && followedBusinessIdSet.has(serviceBusinessId)) {
            breakdown.favoriteBusinessBonus = this.SCORES.FAVORITE_BUSINESS_BONUS;
            score += breakdown.favoriteBusinessBonus;
            reasons.push('Дагасан байгууллагын үйлчилгээ');
          }

          const recentActivityHits = recentActivities.filter(
            (activity) =>
              ['click_category', 'view_service', 'book', 'favorite', 'unfavorite'].includes(activity.action) &&
              (
                (activity.entityType === 'service' && activity.entityId === service.id) ||
                (activity.entityType === 'category' && activity.entityId === service.categoryId)
              )
          );

          if (recentActivityHits.length > 0) {
            breakdown.activity = this.SCORES.RECENT_ACTIVITY;
            score += breakdown.activity;
            reasons.push('Сүүлийн үйлдэлтэй тань таарч байна');
          }

          const hasReviewed = service.reviews.some((r) => r.userId === userId);
          if (hasReviewed) {
            score = 0;
          }

          return {
            service,
            score,
            breakdown,
            reasons,
            avgRating,
            reviewCount: service.reviews.length,
            favoriteCount: service.favorites.length,
          };
        })
      );

      scoredServices.push(...batchScores);
      skip += batchSize;
    }

    // Filter and sort by score
    const rankedCandidates = scoredServices
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score);

    const recommendations = this.selectDiverseCandidates(rankedCandidates, limit);

    // Log recommendations for analytics
    await this.logRecommendations(userId, recommendations);

    return recommendations.map((r) =>
      this.buildRecommendationItem({
        service: r.service,
        score: r.score,
        breakdown: r.breakdown,
        reasons: r.reasons,
        avgRating: r.avgRating,
        reviewCount: r.reviewCount,
        favoriteCount: r.favoriteCount,
      })
    );
  }

  /**
   * Get trending services based on recent activity
   */
  private async getTrendingServiceIds(since: Date): Promise<string[]> {
    const trendingActivities = await this.activityRepository
      .createQueryBuilder('activity')
      .select('activity.entityId')
      .addSelect('COUNT(activity.id)', 'activityCount')
      .where('activity.action IN (:...actions)', {
        actions: ['view_service', 'book', 'favorite']
      })
      .andWhere('activity.entityType = :entityType', { entityType: 'service' })
      .andWhere('activity.createdAt >= :since', { since })
      .groupBy('activity.entityId')
      .orderBy('COUNT(activity.id)', 'DESC')
      .limit(20)
      .getRawMany();

    return trendingActivities.map(t => t.activity_entityId || t.entityId);
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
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

  /**
   * Log recommendations for analytics
   */
  private async logRecommendations(userId: string, recommendations: any[]) {
    const logs = recommendations.map((r) => ({
      userId,
      serviceId: r.service.id,
      score: r.score,
      scoreBreakdown: {
        interestMatch: r.breakdown.interest,
        locationProximity: r.breakdown.location,
        ratingBonus: r.breakdown.rating,
        trendingBonus: r.breakdown.trending,
        favoriteBusinessBonus: r.breakdown.favoriteBusinessBonus,
        recentActivity: r.breakdown.activity,
      },
      reason: r.reasons.join(', '),
    }));

    await this.recommendationLogRepository.save(logs);
  }

  /**
   * Get cold-start recommendations for new/unauthenticated users
   */
  async getColdStartRecommendations(userIdOrLimit: string | number, limit: number = 10, trendingServiceIds: string[] = []) {
    let userId: string | undefined;
    if (typeof userIdOrLimit === 'number') {
      limit = userIdOrLimit;
    } else {
      userId = userIdOrLimit;
    }

    // Check if we have services in database
    const servicesCount = await this.serviceRepository.count({ where: { isApproved: true } });
    if (servicesCount === 0) {
      // Return fallback recommendations for demo
      return this.getFallbackRecommendations(limit);
    }

    let trendingIds = trendingServiceIds;
    if (trendingIds.length === 0) {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      trendingIds = await this.getTrendingServiceIdsCached(sevenDaysAgo);
    }

    const services = await this.serviceRepository.find({
      where: { isApproved: true },
      relations: ['category', 'location', 'reviews', 'favorites'],
    });

    const scored = services.map(service => {
      const hasReviewed = userId ? service.reviews.some((r: any) => r.userId === userId) : false;
      if (hasReviewed) {
        return null;
      }

      const avgRating = service.reviews.length > 0
        ? service.reviews.reduce((sum, r) => sum + r.rating, 0) / service.reviews.length
        : 0;

      let score = 0;
      const reasons: string[] = ['Танд санал болгож буй'];

      if (avgRating >= 4.5) {
        score += this.SCORES.RATING_BONUS;
        reasons.push(`Өндөр үнэлгээтэй (${avgRating.toFixed(1)}⭐)`);
      }

      if (trendingIds.includes(service.id)) {
        score += this.SCORES.TRENDING_BONUS;
        reasons.push('Сүүлийн үед тренд болж байна');
      }

      if (score === 0) {
        score = 1;
        reasons.push('Түгээмэл үйлчилгээ');
      }

      return {
        service,
        score,
        reasons,
        avgRating,
        reviewCount: service.reviews.length,
        favoriteCount: service.favorites.length,
      };
    }).filter(Boolean);

    const ranked = scored.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (b.avgRating !== a.avgRating) {
        return b.avgRating - a.avgRating;
      }
      return b.reviewCount - a.reviewCount;
    });

    const sorted = this.selectDiverseCandidates(ranked, limit);

    return sorted.map(({ service, score, reasons, avgRating, reviewCount, favoriteCount }) =>
      this.buildRecommendationItem({
        service,
        score,
        breakdown: {
          interest: 0,
          activity: 0,
          location: 0,
          rating: avgRating >= 4.5 ? this.SCORES.RATING_BONUS : 0,
          trending: reasons.some((reason) => reason.includes('тренд')) ? this.SCORES.TRENDING_BONUS : 0,
          favoriteBusinessBonus: 0,
        },
        reasons,
        avgRating,
        reviewCount,
        favoriteCount,
      })
    );
  }

  /**
   * Get services by category (legacy method, kept for compatibility)
   */
  async getServicesByCategory(categoryId: string, limit: number = 10) {
    const services = await AppDataSource.createQueryBuilder()
      .select('service.id', 'id')
      .addSelect('service.name', 'name')
      .addSelect('service.description', 'description')
      .addSelect('service.price', 'price')
      .addSelect('service.categoryId', 'categoryId')
      .addSelect('AVG(review.rating)', 'avgRating')
      .addSelect('COUNT(review.id)', 'reviewCount')
      .from(Service, 'service')
      .leftJoin(Review, 'review', 'service.id = review.serviceId')
      .where('service.categoryId = :categoryId', { categoryId })
      .groupBy('service.id')
      .having('AVG(review.rating) >= :minRating', { minRating: 4.0 })
      .orderBy('AVG(review.rating)', 'DESC')
      .limit(limit)
      .getRawMany();

    return services;
  }

  /**
   * Get trending services for display
   */
  async getTrendingServices(limit: number = 10) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trendingServiceIds = await this.getTrendingServiceIdsCached(sevenDaysAgo);

    if (trendingServiceIds.length === 0) return [];

    const services = await this.serviceRepository.find({
      where: { id: In(trendingServiceIds), isApproved: true },
      relations: ['category', 'location', 'reviews'],
      take: limit,
    });

    return services.map(service => ({
      ...service,
      averageRating: service.reviews.length > 0
        ? (service.reviews.reduce((sum, r) => sum + r.rating, 0) / service.reviews.length).toFixed(1)
        : '0.0',
      reviewCount: service.reviews.length,
    }));
  }

  /**
   * Get fallback recommendations for demo when database is empty
   */
  private getFallbackRecommendations(limit: number = 10) {
    const fallbackData = [
      {
        id: '1',
        name: 'Premium Fitness Gym',
        description: 'State-of-the-art gym with modern equipment and professional trainers',
        price: 50000,
        category: { id: 'gym', name: 'Gym' },
        location: { latitude: 47.9185, longitude: 106.9176, address: 'Sukhbaatar District, Ulaanbaatar' },
        score: 3,
        scoreMax: 4,
        reasons: ['Өндөр үнэлгээтэй (4.5⭐)', 'Түгээмэл үйлчилгээ'],
        averageRating: '4.5',
        reviewCount: 120,
        favoriteCount: 45,
      },
      {
        id: '2',
        name: 'Relax Spa Center',
        description: 'Luxurious spa treatments for ultimate relaxation and wellness',
        price: 80000,
        category: { id: 'spa', name: 'Spa' },
        location: { latitude: 47.9203, longitude: 106.9526, address: 'Bayanzurkh District, Ulaanbaatar' },
        score: 4,
        scoreMax: 4,
        reasons: ['Өндөр үнэлгээтэй (4.8⭐)', 'Сүүлийн үед тренд болж байна'],
        averageRating: '4.8',
        reviewCount: 85,
        favoriteCount: 32,
      },
      {
        id: '3',
        name: 'Elegant Salon',
        description: 'Professional hair and beauty services with expert stylists',
        price: 30000,
        category: { id: 'salon', name: 'Salon' },
        location: { latitude: 47.9047, longitude: 106.8834, address: 'Chingeltei District, Ulaanbaatar' },
        score: 2,
        scoreMax: 4,
        reasons: ['Түгээмэл үйлчилгээ', 'Сайн үнэлгээтэй'],
        averageRating: '4.2',
        reviewCount: 95,
        favoriteCount: 28,
      },
      {
        id: '4',
        name: 'Power Gym Pro',
        description: 'High-intensity training facility with personal coaching',
        price: 60000,
        category: { id: 'gym', name: 'Gym' },
        location: { latitude: 47.9078, longitude: 106.8234, address: 'Khan-Uul District, Ulaanbaatar' },
        score: 3,
        scoreMax: 4,
        reasons: ['Өндөр үнэлгээтэй (4.7⭐)', 'Мэргэжлийн дасгалжуулагчтай'],
        averageRating: '4.7',
        reviewCount: 150,
        favoriteCount: 67,
      },
      {
        id: '5',
        name: 'Tranquil Oasis Spa',
        description: 'Holistic wellness center with traditional and modern therapies',
        price: 70000,
        category: { id: 'spa', name: 'Spa' },
        location: { latitude: 47.8431, longitude: 106.7667, address: 'Songino Khairkhan District, Ulaanbaatar' },
        score: 3,
        scoreMax: 4,
        reasons: ['Өндөр үнэлгээтэй (4.6⭐)', 'Бүхэллэг wellness аргачлал'],
        averageRating: '4.6',
        reviewCount: 110,
        favoriteCount: 41,
      },
      {
        id: '6',
        name: 'Beauty Bliss Salon',
        description: 'Complete beauty salon with makeup, nails, and hair services',
        price: 40000,
        category: { id: 'salon', name: 'Salon' },
        location: { latitude: 47.9145, longitude: 106.9098, address: 'Sukhbaatar District, Ulaanbaatar' },
        score: 2,
        scoreMax: 4,
        reasons: ['Бүрэн үйлчилгээ', 'Сайн байршилтай'],
        averageRating: '4.4',
        reviewCount: 78,
        favoriteCount: 23,
      },
    ];

    const normalized = fallbackData.slice(0, limit).map((item) => ({
      ...item,
      name: this.normalizeServiceName(item.name),
      category: {
        ...(item.category as any),
        name: this.translateCategoryName(item.category?.name),
      },
    }));

    return normalized;
  }
}
