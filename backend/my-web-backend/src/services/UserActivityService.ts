import { Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { AppDataSource } from '../../data-source';
import { UserActivity } from '../entities/UserActivity';

/**
 * User Activity Service
 * Tracks and analyzes user interactions for recommendations and analytics
 */
export class UserActivityService {
  private activityRepository = AppDataSource.getRepository(UserActivity);

  /**
   * Log user activity
   */
  async logActivity(
    userId: string,
    action: UserActivity['action'],
    entityType: string,
    entityId: string,
    metadata?: Record<string, any>
  ) {
    const activity = this.activityRepository.create({
      userId,
      action,
      entityType,
      entityId,
      metadata,
    });

    await this.activityRepository.save(activity);
    return activity;
  }

  /**
   * Get user's activity history
   */
  async getUserActivity(
    userId: string,
    limit: number = 50,
    offset: number = 0,
    createdAtRange?: { from?: Date; to?: Date }
  ) {
    try {
      const where: any = { userId };

      if (createdAtRange?.from && createdAtRange?.to) {
        where.createdAt = Between(createdAtRange.from, createdAtRange.to);
      } else if (createdAtRange?.from) {
        where.createdAt = MoreThanOrEqual(createdAtRange.from);
      } else if (createdAtRange?.to) {
        where.createdAt = LessThanOrEqual(createdAtRange.to);
      }

      const [activities, total] = await this.activityRepository.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        take: limit,
        skip: offset,
      });

      return {
        activities,
        total,
      };
    } catch (error: any) {
      const missingTable = typeof error.message === 'string' && /relation\s+"user_activity"\s+does\s+not\s+exist|no\s+such\s+table\s+"?user_activity"?/i.test(error.message);
      const missingRelation = error.code === '42P01';
      if (missingTable || missingRelation) {
        return {
          activities: [],
          total: 0,
        };
      }
      throw error;
    }
  }

  /**
   * Get activity analytics
   */
  async getActivityAnalytics(days: number = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    // Activity counts by action
    const actionStats = await this.activityRepository
      .createQueryBuilder('activity')
      .select('activity.action', 'action')
      .addSelect('COUNT(activity.id)', 'count')
      .where('activity.createdAt >= :since', { since })
      .groupBy('activity.action')
      .getRawMany();

    // Most active users
    const activeUsers = await this.activityRepository
      .createQueryBuilder('activity')
      .select('activity.userId', 'userId')
      .addSelect('COUNT(activity.id)', 'activityCount')
      .where('activity.createdAt >= :since', { since })
      .groupBy('activity.userId')
      .orderBy('activityCount', 'DESC')
      .limit(10)
      .getRawMany();

    // Most viewed entities
    const popularEntities = await this.activityRepository
      .createQueryBuilder('activity')
      .select('activity.entityType', 'entityType')
      .addSelect('activity.entityId', 'entityId')
      .addSelect('COUNT(activity.id)', 'viewCount')
      .where('activity.action = :action', { action: 'view_service' })
      .andWhere('activity.createdAt >= :since', { since })
      .groupBy('activity.entityType')
      .addGroupBy('activity.entityId')
      .orderBy('viewCount', 'DESC')
      .limit(20)
      .getRawMany();

    return {
      actionStats,
      activeUsers,
      popularEntities,
      period: `${days} days`,
    };
  }

  /**
   * Get user's behavior patterns for recommendations
   */
  async getUserBehaviorPatterns(userId: string, days: number = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const activities = await this.activityRepository.find({
      where: {
        userId,
        createdAt: { $gte: since } as any,
      },
      order: { createdAt: 'DESC' },
    });

    // Analyze patterns
    const categoryClicks = activities
      .filter(a => a.action === 'click_category')
      .reduce((acc, a) => {
        acc[a.entityId] = (acc[a.entityId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    const serviceViews = activities
      .filter(a => a.action === 'view_service')
      .reduce((acc, a) => {
        acc[a.entityId] = (acc[a.entityId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    const searches = activities
      .filter(a => a.action === 'search')
      .map(a => a.metadata?.query)
      .filter(Boolean);

    return {
      totalActivities: activities.length,
      categoryPreferences: Object.entries(categoryClicks)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5),
      frequentlyViewedServices: Object.entries(serviceViews)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10),
      recentSearches: searches.slice(0, 10),
      activityTimeline: activities.slice(0, 20),
    };
  }

  /**
   * Clean old activity data (for maintenance)
   */
  async cleanOldActivities(daysToKeep: number = 365) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const result = await this.activityRepository.delete({
      createdAt: { $lt: cutoffDate } as any,
    });

    return {
      deletedCount: result.affected || 0,
      message: `Cleaned activities older than ${daysToKeep} days`,
    };
  }
}
