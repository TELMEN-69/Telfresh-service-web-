import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';
import { TeamMember } from './TeamMember';
import { Business } from './Business';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type WorkShiftStatus = 'active' | 'inactive';

@Entity('work_shifts')
@Unique(['businessId', 'date', 'teamMemberId', 'serviceId'])
export class WorkShift {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: false, name: 'businessId' })
  businessId!: string;

  @ManyToOne(() => Business, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'businessId' })
  business?: Business;

  @Column({ type: 'uuid', nullable: true, name: 'teamMemberId' })
  teamMemberId!: string | null;

  @ManyToOne(() => TeamMember, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'teamMemberId' })
  teamMember?: TeamMember | null;

  @Column({ type: 'uuid', nullable: true, name: 'serviceId' })
  serviceId!: string | null;

  @Column({ type: 'varchar', nullable: true, name: 'title' })
  title!: string | null;

  @Column({
    type: 'enum',
    enum: ['active', 'inactive'],
    nullable: false,
    default: 'active',
  })
  status!: WorkShiftStatus;

  @Column({ type: 'date', nullable: true, name: 'date' })
  date!: Date | null;

  @Column({
    type: 'enum',
    enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    nullable: true,
    name: 'dayOfWeek',
  })
  dayOfWeek!: DayOfWeek | null;

  @Column({ type: 'date', nullable: true, name: 'weekStartDate' })
  weekStartDate!: Date | null;

  @Column({ type: 'varchar', nullable: false, name: 'startTime' })
  startTime!: string;

  @Column({ type: 'varchar', nullable: false, name: 'endTime' })
  endTime!: string;

  @Column({ type: 'text', nullable: true, name: 'note' })
  note!: string | null;

  @Column({ type: 'integer', nullable: false, name: 'totalHours', default: 0 })
  totalHours!: number;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date;
}
