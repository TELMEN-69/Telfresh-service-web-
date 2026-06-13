import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type AdvertisementStatus = 'pending' | 'approved' | 'rejected' | 'inactive' | 'archived';

@Entity('advertisements')
export class Advertisement {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'varchar', length: 200, nullable: false })
  title!: string;

  @Column({ type: 'text', nullable: false })
  description!: string;

  @Column({ type: 'varchar', length: 1000, nullable: true, name: 'imageUrl' })
  imageUrl?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'targetUrl' })
  targetUrl?: string | null;

  @Index()
  @Column({
    type: 'enum',
    enum: ['pending', 'approved', 'rejected', 'inactive', 'archived'],
    nullable: false,
    default: 'pending',
    name: 'status',
  })
  status!: AdvertisementStatus;

  @Index()
  @Column({ type: 'int', nullable: false, default: 0, name: 'viewsCount' })
  viewsCount!: number;

  @Column({ type: 'uuid', nullable: true, name: 'createdBy' })
  createdBy?: string | null;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt!: Date;
}
