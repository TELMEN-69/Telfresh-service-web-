import { AppDataSource } from '../../data-source';
import { Review } from '../entities/Review';
import { User } from '../entities/User';
import { Service } from '../entities/Service';
import { UserActivity } from '../entities/UserActivity';

/**
 * Review Service
 * Handles user reviews and ratings
 */
export class ReviewService {
  private reviewRepository = AppDataSource.getRepository(Review);
  private userRepository = AppDataSource.getRepository(User);
  private serviceRepository = AppDataSource.getRepository(Service);
  private activityRepository = AppDataSource.getRepository(UserActivity);

  /**
   * Add or update a review
   */
  async addReview(userId: string, serviceId: string, rating: number, comment?: string) {
    // Validate rating
    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    // Check if user and service exist
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    const service = await this.serviceRepository.findOne({ where: { id: serviceId } });
    if (!service) throw new Error('Service not found');

    if (!service.isApproved) {
      throw new Error('Service is not approved');
    }

    // Check if user already reviewed this service
    let review = await this.reviewRepository.findOne({
      where: { userId, serviceId }
    });

    if (review) {
      // Update existing review
      review.rating = rating;
      review.comment = comment;
      review.updatedAt = new Date();
    } else {
      // Create new review
      review = this.reviewRepository.create({
        userId,
        serviceId,
        rating,
        comment,
      });
    }

    await this.reviewRepository.save(review);

    // Log activity
    await this.activityRepository.save({
      userId,
      action: 'review',
      entityType: 'service',
      entityId: serviceId,
      metadata: { rating, comment: comment ? true : false },
    });

    return review;
  }

  /**
   * Get reviews for a service
   */
  async getServiceReviews(serviceId: string, limit: number = 20, offset: number = 0) {
    const [reviews, total] = await this.reviewRepository.findAndCount({
      where: { serviceId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    // Calculate average rating
    const ratings = reviews.map(r => r.rating);
    const averageRating = ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
      : 0;

    return {
      reviews: reviews.map(review => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        user: {
          id: review.user.id,
          name: review.user.name,
        },
      })),
      total,
      averageRating: parseFloat(averageRating.toFixed(1)),
      totalReviews: total,
    };
  }

  /**
   * Get user's reviews
   */
  async getUserReviews(userId: string, limit: number = 20, offset: number = 0) {
    const [reviews, total] = await this.reviewRepository.findAndCount({
      where: { userId },
      relations: ['service', 'service.category'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return {
      reviews: reviews.map(review => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        service: {
          id: review.service.id,
          name: review.service.name,
          category: review.service.category,
        },
      })),
      total,
    };
  }

  /**
   * Delete a review
   */
  async deleteReview(userId: string, reviewId: string) {
    const review = await this.reviewRepository.findOne({
      where: { id: reviewId, userId }
    });

    if (!review) {
      throw new Error('Review not found or not owned by user');
    }

    await this.reviewRepository.remove(review);

    return { message: 'Review deleted successfully' };
  }

  /**
   * Get service rating summary
   */
  async getServiceRatingSummary(serviceId: string) {
    const reviews = await this.reviewRepository.find({
      where: { serviceId },
      select: ['rating'],
    });

    if (reviews.length === 0) {
      return {
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
    }

    const ratings = reviews.map(r => r.rating);
    const averageRating = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;

    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ratings.forEach(rating => {
      ratingDistribution[rating as keyof typeof ratingDistribution]++;
    });

    return {
      averageRating: parseFloat(averageRating.toFixed(1)),
      totalReviews: reviews.length,
      ratingDistribution,
    };
  }
}
