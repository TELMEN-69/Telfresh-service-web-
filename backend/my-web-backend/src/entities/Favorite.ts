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
import { Service } from './Service';

/**
 * Favorites Entity - Represents a user's favorite services
 * Relationships:
 *   - N:1 with User (many favorites by one user)
 *   - N:1 with Service (many users can favorite one service)
 */
@Entity('favorites')
@Unique(['userId', 'serviceId']) // Prevent duplicate favorites
export class Favorite {
  // Primary key - unique identifier for each favorite
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Foreign key to User - who favorited the service
  @Column({ type: 'uuid', nullable: false })
  userId!: string;

  // Foreign key to Service - which service is favorited
  @Column({ type: 'uuid', nullable: false })
  serviceId!: string;

  // Timestamp when favorite was created
  @CreateDateColumn()
  createdAt!: Date;

  // Many-to-One relationship: Many favorites by one user
  @ManyToOne(() => User, (user) => user.favorites, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user!: User;

  // Many-to-One relationship: Many users can favorite one service
  @ManyToOne(() => Service, (service) => service.favorites, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'serviceId' })
  service!: Service;
}