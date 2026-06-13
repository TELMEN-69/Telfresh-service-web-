import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { User } from './User';
import { Category } from './Category';

/**
 * UserInterest Entity - Junction table for N:M relationship between User and Category
 * Represents which categories a user is interested in
 * Relationships:
 *   - N:1 with User (many user interests belong to one user)
 *   - N:1 with Category (many user interests can refer to one category)
 */
@Entity('user_interests')
@Unique(['userId', 'categoryId']) // Ensure a user can't have duplicate interests in same category
export class UserInterest {
  // Primary key - unique identifier for each interest record
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Foreign key to User
  @Column({ type: 'uuid', nullable: false })
  userId!: string;

  // Foreign key to Category
  @Column({ type: 'uuid', nullable: false })
  categoryId!: string;

  // Timestamp when user marked interest in this category
  @CreateDateColumn()
  createdAt!: Date;

  // Many-to-One relationship: Many interests belong to one user
  @ManyToOne(() => User, (user) => user.interests, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user!: User;

  // Many-to-One relationship: Many interests can refer to one category
  @ManyToOne(() => Category, (category) => category.interests, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'categoryId' })
  category!: Category;
}
