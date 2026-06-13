import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Review } from './Review';
import { UserInterest } from './UserInterest';
import { Category } from './Category';
import { Favorite } from './Favorite';
import { Booking } from './Booking';
import { UserActivity } from './UserActivity';

/**
 * User Entity - Represents a user in the system
 * Relationships:
 *   - N:M with Category (through UserInterest table)
 *   - 1:N with Review (one user can write many reviews)
 *   - 1:N with Favorite (one user can favorite many services)
 *   - 1:N with Booking (one user can make many bookings)
 *   - 1:N with UserActivity (one user can have many activities)
 */
@Entity('users')
export class User {
  // Primary key - unique identifier for each user
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // User's email address - unique and required for authentication
  @Column({ type: 'varchar', unique: true, nullable: false })
  email!: string;

  // User's display name
  @Column({ type: 'varchar', nullable: false })
  name!: string;

  // Optional phone number for the user profile
  @Column({ type: 'varchar', nullable: true })
  phone?: string;

  // Optional avatar image URL for the user profile
  @Column({ type: 'varchar', nullable: true })
  avatar?: string;

  // Hashed password - stored securely using bcrypt
  @Column({ type: 'varchar', nullable: false })
  password!: string;

  // User role - determines access level
  @Column({
    type: 'enum',
    enum: ['user', 'businessman', 'admin'],
    default: 'user',
    nullable: false,
  })
  role!: 'user' | 'businessman' | 'admin';

  @Column({ type: 'boolean', default: true, nullable: false, name: 'isActive' })
  isActive!: boolean;

  // Timestamp when user account was created
  @CreateDateColumn()
  createdAt!: Date;

  // Timestamp of last account update
  @UpdateDateColumn()
  updatedAt!: Date;

  // One-to-Many relationship: One user can have many reviews
  @OneToMany(() => Review, (review) => review.user, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  reviews!: Review[];

  // One-to-Many relationship: One user can have many favorites
  @OneToMany(() => Favorite, (favorite) => favorite.user, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  favorites!: Favorite[];

  // One-to-Many relationship: One user can have many bookings
  @OneToMany(() => Booking, (booking) => booking.user, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  bookings!: Booking[];

  // One-to-Many relationship: One user can have many activities
  @OneToMany(() => UserActivity, (activity) => activity.userId, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  activities!: UserActivity[];

  // Many-to-Many relationship: User's interested categories (through UserInterest junction table)
  @OneToMany(() => UserInterest, (interest) => interest.user, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  interests!: UserInterest[];
}
