import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './User';

export type AdminRequestType = 'become_businessman' | 'report_service' | 'other';
export type AdminRequestStatus = 'pending' | 'approved' | 'rejected';

@Entity('admin_requests')
export class AdminRequest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: false })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user?: User;

  @Column({
    type: 'enum',
    enum: ['become_businessman', 'report_service', 'other'],
    nullable: false,
  })
  type!: AdminRequestType;

  @Column({ type: 'text', nullable: false })
  message!: string;

  @Column({
    type: 'enum',
    enum: ['pending', 'approved', 'rejected'],
    nullable: false,
    default: 'pending',
  })
  status!: AdminRequestStatus;

  @Column({ type: 'text', nullable: true, name: 'adminReply' })
  adminReply!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
