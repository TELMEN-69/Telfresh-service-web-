import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';
import { Service } from '../entities/Service';
import { Category } from '../entities/Category';
import { Review } from '../entities/Review';
import { Booking } from '../entities/Booking';
import { UserActivity } from '../entities/UserActivity';
import { RecommendationLog } from '../entities/RecommendationLog';
import { MoreThanOrEqual } from 'typeorm';

/**
 * Analytics Service
 * Provides comprehensive analytics and insights
 */
export class AnalyticsService {
  private userRepository = AppDataSource.getRepository(User);
  private serviceRepository = AppDataSource.getRepository(Service);
  private categoryRepository = AppDataSource.getRepository(Category);
  private reviewRepository = AppDataSource.getRepository(Review);
  private bookingRepository = AppDataSource.getRepository(Booking);
  private activityRepository = AppDataSource.getRepository(UserActivity);
  private recommendationLogRepository = AppDataSource.getRepository(RecommendationLog);

  /**
   * Get dashboard overview metrics (admin analytics)
   * Shape expected by frontend:
   * { totalUsers, totalBookings, revenue, activeBusinesses }
   */
  async getDashboardOverview() {
    const totalUsers = await this.userRepository.count();
    const totalBookings = await this.bookingRepository.count();

    const revenueResult = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoin('booking.service', 'service')
      .select('COALESCE(SUM(service.price), 0)', 'revenue')
      .where('booking.status IN (:...statuses)', { statuses: ['confirmed', 'completed'] })
      .getRawOne<{ revenue: string }>();

    const revenue = revenueResult?.revenue ? parseFloat(revenueResult.revenue) : 0;

    const since = new Date();
    since.setDate(since.getDate() - 30);

    const activeBusinessesResult = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoin('booking.service', 'service')
      .innerJoin('service.location', 'location')
      .select('COUNT(DISTINCT location.id)', 'activeBusinesses')
      .where('booking.status IN (:...statuses)', { statuses: ['confirmed', 'completed'] })
      .andWhere('booking.createdAt >= :since', { since })
      .getRawOne<{ activeBusinesses: string }>();

    const activeBusinesses = activeBusinessesResult?.activeBusinesses
      ? parseInt(activeBusinessesResult.activeBusinesses, 10)
      : 0;

    return {
      totalUsers,
      totalBookings,
      revenue,
      activeBusinesses,
    };
  }

  /**
   * Get popular categories analytics
   */
  async getPopularCategories(limit: number = 10) {
    const categories = await this.categoryRepository.find({
      relations: ['services', 'services.reviews', 'services.bookings'],
    });

    const categoryStats = categories.map((category) => {
      const services = Array.isArray(category.services) ? category.services : [];
      const totalReviews = services.reduce((sum, service) => sum + (service.reviews?.length ?? 0), 0);
      const totalBookings = services.reduce((sum, service) => sum + (service.bookings?.length ?? 0), 0);
      const avgRating =
        services.length > 0
          ? services.reduce((sum, service) => {
              const reviews = Array.isArray(service.reviews) ? service.reviews : [];
              const serviceAvg =
                reviews.length > 0
                  ? reviews.reduce((rSum, review) => rSum + Number(review.rating || 0), 0) / reviews.length
                  : 0;
              return sum + serviceAvg;
            }, 0) / services.length
          : 0;

      return {
        id: category.id,
        name: category.name,
        serviceCount: services.length,
        totalReviews,
        totalBookings,
        averageRating: parseFloat(avgRating.toFixed(1)),
      };
    });

    return categoryStats.sort((a, b) => b.totalBookings - a.totalBookings).slice(0, limit);
  }

  /**
   * Get top services analytics
   */
  async getTopServices(limit: number = 10) {
    const services = await this.serviceRepository.find({
      relations: ['category', 'reviews', 'bookings', 'favorites'],
    });

    const serviceStats = services.map((service) => {
      const reviews = Array.isArray(service.reviews) ? service.reviews : [];
      const bookings = Array.isArray(service.bookings) ? service.bookings : [];
      const favorites = Array.isArray(service.favorites) ? service.favorites : [];

      return {
        id: service.id,
        name: service.name,
        category: service.category?.name ?? 'Uncategorized',
        reviewCount: reviews.length,
        bookingCount: bookings.length,
        favoriteCount: favorites.length,
        averageRating:
          reviews.length > 0 ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length : 0,
      };
    });

    return serviceStats.sort((a, b) => b.bookingCount - a.bookingCount).slice(0, limit);
  }

  /**
   * Get user engagement metrics
   */
  async getUserEngagement(days: number = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const [
      activeUsers,
      newUsers,
      totalActivities,
      recommendationClicks,
    ] = await Promise.all([
      // Active users (with activities in period)
      this.activityRepository
        .createQueryBuilder('activity')
        .select('COUNT(DISTINCT activity.userId)', 'count')
        .where('activity.createdAt >= :since', { since })
        .getRawOne(),

      // New users in period
      this.userRepository.count({
        where: {
          createdAt: MoreThanOrEqual(since),
        },
      }),

      // Total activities
      this.activityRepository.count({
        where: {
          createdAt: MoreThanOrEqual(since),
        },
      }),

      // Recommendation clicks
      this.recommendationLogRepository.count({
        where: {
          clicked: true,
          createdAt: MoreThanOrEqual(since),
        },
      }),
    ]);

    return {
      activeUsers: activeUsers?.count || 0,
      newUsers,
      totalActivities,
      recommendationClicks,
      period: `${days} days`,
      engagementRate: activeUsers?.count
        ? ((recommendationClicks / (activeUsers.count * 10)) * 100).toFixed(1) // Assuming 10 recommendations per user
        : '0.0',
    };
  }

  /**
   * Get recommendation performance metrics
   */
  async getRecommendationPerformance(days: number = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const logs = await this.recommendationLogRepository.find({
      where: {
        createdAt: MoreThanOrEqual(since),
      },
    });

    if (logs.length === 0) {
      return {
        totalRecommendations: 0,
        averageScore: 0,
        clickThroughRate: 0,
        topReasons: [],
      };
    }

    const clickedLogs = logs.filter(log => log.clicked);
    const clickThroughRate = (clickedLogs.length / logs.length) * 100;

    const averageScore = logs.reduce((sum, log) => sum + log.score, 0) / logs.length;

    // Top recommendation reasons
    const reasonCounts: Record<string, number> = {};
    logs.forEach(log => {
      const reasons = (log.reason ?? '')
        .split(', ')
        .map(r => r.trim())
        .filter((r): r is string => r.length > 0);

      reasons.forEach(reason => {
        reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
      });
    });

    const topReasons = Object.entries(reasonCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([reason, count]) => ({ reason, count }));

    return {
      totalRecommendations: logs.length,
      averageScore: parseFloat(averageScore.toFixed(1)),
      clickThroughRate: parseFloat(clickThroughRate.toFixed(1)),
      topReasons,
    };
  }


  /**
   * Get booking trends grouped by month (for chart)
   * Returns:
   * Array<{ date: 'YYYY-MM', bookings: number, revenue: number }>
   */
  async getBookingTrends(days: number = 365) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const rows = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoin('booking.service', 'service')
      .select("to_char(date_trunc('month', booking.createdAt), 'YYYY-MM')", 'date')
      .addSelect('COUNT(booking.id)', 'bookings')
      .addSelect('COALESCE(SUM(COALESCE(service.price, 0)), 0)', 'revenue')
      .where('booking.createdAt >= :since', { since })
      .andWhere('booking.status IN (:...statuses)', { statuses: ['confirmed', 'completed'] })
      .groupBy("date_trunc('month', booking.createdAt)")
      .orderBy("date_trunc('month', booking.createdAt)", 'ASC')
      .getRawMany<{ date: string; bookings: string; revenue: string }>();

    return rows
      .map((row) => ({
        date: row.date,
        bookings: parseInt(row.bookings, 10) || 0,
        revenue: row.revenue ? parseFloat(row.revenue) : 0,
      }))
      .slice(-12);
  }
}
