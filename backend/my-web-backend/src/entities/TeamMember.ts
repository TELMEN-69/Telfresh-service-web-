import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Business } from './Business';

export type PermissionRole = 'workspace_owner' | 'manager' | 'employee' | 'no_access';
export type TeamMemberStatus = 'active' | 'inactive';

@Entity('team_members')
@Unique(['businessId', 'email'])
export class TeamMember {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: false, name: 'businessId' })
  businessId!: string;

  @ManyToOne(() => Business, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'businessId' })
  business?: Business;

  @Column({ type: 'varchar', nullable: false })
  name!: string;

  @Column({ type: 'varchar', nullable: false })
  email!: string;

  @Column({ type: 'varchar', nullable: true })
  phone?: string | null;

  @Column({ type: 'varchar', nullable: false, default: 'employee' })
  role!: string;

  @Column({
    type: 'enum',
    enum: ['workspace_owner', 'manager', 'employee', 'no_access'],
    nullable: false,
    default: 'employee',
    name: 'permissionRole',
  })
  permissionRole!: PermissionRole;

  @Column({ type: 'enum', enum: ['active', 'inactive'], nullable: false, default: 'active' })
  status!: TeamMemberStatus;

  @Column({ type: 'simple-array', nullable: false, default: '' })
  assignedServices!: string[];

  @Column({ type: 'varchar', nullable: true })
  avatar?: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date;
}
