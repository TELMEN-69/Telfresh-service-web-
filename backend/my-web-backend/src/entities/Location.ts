import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import type { Service } from './Service';

/**
 * Location Entity
 * Represents a business location or venue where services are offered.
 * Relationships:
 *   - 1:N with Service (one location has many services)
 */
@Entity('locations')
export class Location {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', nullable: false })
  name!: string;

  @Column({ type: 'varchar', nullable: false })
  address!: string;

  @Column({ type: 'varchar', nullable: false })
  city!: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude!: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude!: number;

  // Owner user of this business location (used for business ownership checks)
  @Column({ type: 'uuid', nullable: true, name: 'ownerId' })
  ownerId?: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  // One-to-Many relationship: one location has many services
  // Use string targets to avoid runtime circular-import metadata issues.
  @OneToMany('Service', 'location', {
    cascade: true,
    onDelete: 'CASCADE',
  })
  services!: Service[];
}
