import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Unique, Index } from 'typeorm';

export type ServiceApprovalNotificationType = 'service_approved';

/**
 * ServiceApprovalNotification
 *
 * Customer notification when an admin approves a newly created service.
 *
 * Unique rule:
 * - One customer -> one service notification (customerId + serviceId)
 */
@Entity('service_approval_notifications')
@Unique(['customerId', 'serviceId'])
export class ServiceApprovalNotification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'customerId' })
  customerId!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'businessId' })
  businessId!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'serviceId' })
  serviceId!: string;

  @Column({
    type: 'enum',
    enum: ['service_approved'],
    nullable: false,
    default: 'service_approved',
    name: 'type',
  })
  type!: ServiceApprovalNotificationType;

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
