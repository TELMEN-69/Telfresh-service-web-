import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export type PromotionTargetSegment = 'all' | 'new' | 'loyal' | 'lapsed';
export type PromotionStatus = 'pending' | 'approved' | 'rejected' | 'active' | 'inactive' | 'archived' | 'expired';

@Entity('promotions')
export class Promotion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false, name: 'businessId' })
  businessId!: string;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'serviceId' })
  serviceId?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'ownerId' })
  ownerId?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'createdBy' })
  createdBy?: string | null;

  @Column({ type: 'varchar', length: 200, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false })
  description!: string;

  @Column({ type: 'varchar', length: 1000, nullable: true, name: 'imageUrl' })
  imageUrl?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'redirectUrl' })
  redirectUrl?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'targetUrl' })
  targetUrl?: string | null;

  @Column({ type: 'int', nullable: true, name: 'discountPercent' })
  discountPercent?: number | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, name: 'budget' })
  budget?: string | null;

  @Column({ type: 'timestamp', nullable: true, name: 'startDate' })
  startDate?: Date | null;

  @Column({ type: 'timestamp', nullable: true, name: 'endDate' })
  endDate?: Date | null;

  @Column({ type: 'timestamp', nullable: false, name: 'validUntil' })
  validUntil!: Date;

  @Column({ type: 'simple-array', nullable: false, name: 'targetSegments' })
  targetSegments!: PromotionTargetSegment[];

  @CreateDateColumn({ name: 'createdAt' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt!: Date;

  @Column({
    type: 'enum',
    enum: ['pending', 'approved', 'rejected', 'active', 'inactive', 'archived', 'expired'],
    nullable: false,
    default: 'pending',
    name: 'status',
  })
  status!: PromotionStatus;

  @Column({ type: 'uuid', nullable: true, name: 'approvedBy' })
  approvedBy?: string | null;

  @Column({ type: 'timestamp', nullable: true, name: 'approvedAt' })
  approvedAt?: Date | null;

  @Column({ type: 'uuid', nullable: true, name: 'rejectedBy' })
  rejectedBy?: string | null;

  @Column({ type: 'timestamp', nullable: true, name: 'rejectedAt' })
  rejectedAt?: Date | null;

  @Column({ type: 'text', nullable: true, name: 'rejectionReason' })
  rejectionReason?: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'reviewedBy' })
  reviewedBy?: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true, name: 'createdByRole' })
  createdByRole?: string | null;

  @Column({ type: 'int', nullable: false, default: 0, name: 'views' })
  views!: number;

  @Column({ type: 'int', nullable: false, default: 0, name: 'clicks' })
  clicks!: number;

  @Column({ type: 'int', nullable: false, default: 0, name: 'reachCount' })
  reachCount!: number;

  get targetLink(): string | null {
    return this.redirectUrl ?? this.targetUrl ?? null;
  }

  set targetLink(value: string | null) {
    this.redirectUrl = value;
    this.targetUrl = value;
  }

  get rejectReason(): string | null | undefined {
    return this.rejectionReason;
  }

  set rejectReason(value: string | null | undefined) {
    this.rejectionReason = value ?? null;
  }
}
