import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

/**
 * RecommendationLogs Entity - Logs recommendation scores and reasons for analytics
 */
@Entity('recommendation_logs')
@Index(['userId', 'createdAt']) // Optimize user history queries
@Index(['serviceId', 'createdAt']) // Optimize service analytics
export class RecommendationLog {
  // Primary key - unique identifier for each log entry
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Foreign key to User - who received the recommendation
  @Column({ type: 'uuid', nullable: false })
  userId!: string;

  // Foreign key to Service - which service was recommended
  @Column({ type: 'uuid', nullable: false })
  serviceId!: string;

  // Final recommendation score
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: false })
  score!: number;

  // Breakdown of score components (JSON)
  @Column({ type: 'jsonb', nullable: true })
  scoreBreakdown!: {
    interestMatch: number;
    locationProximity: number;
    ratingBonus: number;
    trendingBonus: number;
    recentActivity: number;
  };

  // Reason for recommendation (human-readable)
  @Column({ type: 'text', nullable: true })
  reason!: string;

  // Algorithm version used
  @Column({ type: 'varchar', default: 'v1.0', nullable: false })
  algorithmVersion!: string;

  // Whether user clicked/interacted with this recommendation
  @Column({ type: 'boolean', default: false, nullable: false })
  clicked!: boolean;

  // Timestamp when recommendation was generated
  @CreateDateColumn()
  createdAt!: Date;
}