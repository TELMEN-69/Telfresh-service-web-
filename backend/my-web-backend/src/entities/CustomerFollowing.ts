import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Unique, Index } from 'typeorm';

/**
 * CustomerFollowing
 *
 * Represents that a customer follows a business (equivalent to ❤️/follow).
 * Used as the base recipient set for promotion notifications.
 */
@Entity('customer_following')
@Unique(['customerId', 'businessId'])
export class CustomerFollowing {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'customerId' })
  customerId!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'businessId' })
  businessId!: string;

  @CreateDateColumn({ name: 'followedAt' })
  followedAt!: Date;
}
