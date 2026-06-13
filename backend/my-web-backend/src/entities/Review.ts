import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User';
import { Service } from './Service';

/**
 * Review Entity - Represents a user's review and rating of a service
 * Relationships:
 *   - N:1 with User (many reviews written by one user)
 *   - N:1 with Service (many reviews for one service)
 */
@Entity('reviews')
export class Review {
  // Primary key - unique identifier for each review
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Foreign key to User - who wrote this review
  @Column({ type: 'uuid', nullable: false })
  userId!: string;

  // Foreign key to Service - which service is being reviewed
  @Column({ type: 'uuid', nullable: false })
  serviceId!: string;

  // Rating given by user (1-5 stars)
  // This is a key field for the recommendation algorithm
  @Column({ type: 'numeric', precision: 3, scale: 1, nullable: false })
  rating!: number;

  // Text comment/review from the user
  @Column({ type: 'text', nullable: true })
  comment!: string;

  // Timestamp when review was created
  @CreateDateColumn()
  createdAt!: Date;

  // Timestamp of last review update
  @UpdateDateColumn()
  updatedAt!: Date;

  // Many-to-One relationship: Many reviews written by one user
  @ManyToOne(() => User, (user) => user.reviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user!: User;

  // Many-to-One relationship: Many reviews for one service
  @ManyToOne(() => Service, (service) => service.reviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'serviceId' })
  service!: Service;
}
