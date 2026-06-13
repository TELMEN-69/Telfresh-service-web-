import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Unique, Index } from 'typeorm';

export type PromotionNotificationType = 'promotion';

/**
 * PromotionNotification (Зар/Урамшууллын notification)
 *
 * Rules:
 * - One promotion -> one customer only (enforced via unique constraint on customerId+promotionId)
 * - Mark read/unread via isRead
 */
@Entity('promotion_notifications')
@Unique(['customerId', 'promotionId'])
export class PromotionNotification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'customerId' })
  customerId!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'businessId' })
  businessId!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'promotionId' })
  promotionId!: string;

  @Column({
    type: 'enum',
    enum: ['promotion'],
    nullable: false,
    default: 'promotion',
    name: 'type',
  })
  type!: PromotionNotificationType;

  @Column({ type: 'varchar', length: 200, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false })
  body!: string;

  @Column({ type: 'varchar', length: 1000, nullable: true, name: 'imageUrl' })
  imageUrl?: string | null;

  @Index()
  @Column({ type: 'boolean', nullable: false, default: false, name: 'isRead' })
  isRead!: boolean;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt!: Date;
}
