import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User';

export type SupportRequestUserRole = 'user' | 'businessman' | 'admin';
export type SupportRequestType = 'support' | 'business_upgrade';
export type SupportRequestCategory =
  | 'general'
  | 'booking'
  | 'business'
  | 'payment'
  | 'technical'
  | 'advertisement'
  | 'other';
export type SupportRequestStatus = 'open' | 'pending' | 'answered' | 'resolved' | 'closed' | 'approved' | 'rejected';
export type SupportRequestPriority = 'low' | 'normal' | 'high';

@Entity('support_requests')
export class SupportRequest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid', nullable: false })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user?: User;

  @Column({
    type: 'enum',
    enum: ['user', 'businessman', 'admin'],
    nullable: false,
  })
  userRole!: SupportRequestUserRole;

  @Index()
  @Column({
    type: 'enum',
    enum: ['support', 'business_upgrade'],
    nullable: false,
    default: 'support',
    name: 'requestType',
  })
  requestType!: SupportRequestType;

  @Column({ type: 'varchar', length: 120, nullable: false })
  userName!: string;

  @Column({ type: 'varchar', length: 200, nullable: false })
  userEmail!: string;

  @Column({ type: 'varchar', length: 160, nullable: true, name: 'businessName' })
  businessName?: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true, name: 'businessCategory' })
  businessCategory?: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true, name: 'suggestedCategory' })
  suggestedCategory?: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true, name: 'phone' })
  phone?: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true, name: 'businessEmail' })
  businessEmail?: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'address' })
  address?: string | null;

  @Column({ type: 'text', nullable: true, name: 'description' })
  description?: string | null;

  @Index()
  @Column({
    type: 'enum',
    enum: ['general', 'booking', 'business', 'payment', 'technical', 'advertisement', 'other'],
    nullable: false,
    default: 'general',
  })
  category!: SupportRequestCategory;

  @Column({ type: 'varchar', length: 200, nullable: true })
  subject?: string | null;

  @Column({ type: 'text', nullable: false })
  message!: string;

  @Index()
  @Column({
    type: 'enum',
    enum: ['open', 'pending', 'answered', 'resolved', 'closed', 'approved', 'rejected'],
    nullable: false,
    default: 'open',
  })
  status!: SupportRequestStatus;

  @Index()
  @Column({
    type: 'enum',
    enum: ['low', 'normal', 'high'],
    nullable: false,
    default: 'normal',
  })
  priority!: SupportRequestPriority;

  @Column({ type: 'text', nullable: true, name: 'adminReply' })
  adminReply?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'adminId' })
  adminId?: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'adminId' })
  admin?: User | null;

  @Index()
  @Column({ type: 'uuid', nullable: true, name: 'reviewedBy' })
  reviewedBy?: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewedBy' })
  reviewer?: User | null;

  @Column({ type: 'timestamp with time zone', nullable: true, name: 'reviewedAt' })
  reviewedAt?: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true, name: 'repliedAt' })
  repliedAt?: Date | null;

  @Index()
  @Column({ type: 'boolean', nullable: false, default: false, name: 'isReadByAdmin' })
  isReadByAdmin!: boolean;

  @Index()
  @Column({ type: 'boolean', nullable: false, default: false, name: 'isReadByUser' })
  isReadByUser!: boolean;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt!: Date;
}
