import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index, Unique } from 'typeorm';

export type NotificationType =
  | 'advertisement_pending_approval'
  | 'advertisement_approved'
  | 'advertisement_rejected'
  | 'promotion_pending_approval'
  | 'promotion_approved'
  | 'promotion_rejected'
  | 'new_promotion_from_followed_business'
  | 'booking_status_changed'
  | 'business_upgrade_approved'
  | 'business_upgrade_rejected'
  | 'service_approval_requested'
  | 'service_approved'
  | 'service_approval_rejected'
  | 'new_service_from_followed_business'
  | 'support_request_created'
  | 'support_request_answered'
  | 'system';

@Entity('notifications')
@Unique(['eventKey'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'recipientId' })
  recipientId!: string;

  @Column({ type: 'uuid', nullable: true, name: 'actorId' })
  actorId?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'businessId' })
  businessId?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'serviceId' })
  serviceId?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'advertisementId' })
  advertisementId?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'promotionId' })
  promotionId?: string | null;

  @Index()
  @Column({ type: 'varchar', length: 120, nullable: false })
  type!: NotificationType;

  @Column({ type: 'varchar', length: 200, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false })
  message!: string;

  @Column({ type: 'varchar', length: 1000, nullable: true, name: 'link' })
  link?: string | null;

  @Index()
  @Column({ type: 'boolean', nullable: false, default: false, name: 'isRead' })
  isRead!: boolean;

  @Index()
  @Column({ type: 'varchar', length: 300, nullable: false, unique: true, name: 'eventKey' })
  eventKey!: string;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt!: Date;
}
