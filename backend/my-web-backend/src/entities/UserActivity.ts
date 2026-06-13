import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

/**
 * UserActivity Entity - Tracks user interactions for analytics and recommendations
 * Actions: view_service, click_category, search, favorite, book, review
 */
@Entity('user_activity')
@Index(['userId', 'createdAt']) // Optimize queries by user and time
@Index(['action', 'createdAt']) // Optimize analytics queries
export class UserActivity {
  // Primary key - unique identifier for each activity
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Foreign key to User - who performed the action
  @Column({ type: 'uuid', nullable: false })
  userId!: string;

  // Type of action performed
  @Column({
    type: 'enum',
    enum: [
      'view_service',
      'click_category',
      'search',
      'favorite',
      'unfavorite',
      'book',
      'review',
      'share',
    ],
    nullable: false,
  })
  action!:
    | 'view_service'
    | 'click_category'
    | 'search'
    | 'favorite'
    | 'unfavorite'
    | 'book'
    | 'review'
    | 'share';

  // Type of entity affected (service, category, etc.)
  @Column({ type: 'varchar', nullable: false })
  entityType!: string;

  // ID of the entity affected
  @Column({ type: 'uuid', nullable: false })
  entityId!: string;

  // Additional metadata (JSON for flexibility)
  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, any>;

  // Timestamp when activity occurred
  @CreateDateColumn()
  createdAt!: Date;
}