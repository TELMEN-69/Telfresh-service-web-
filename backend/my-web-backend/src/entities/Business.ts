import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Location } from './Location';

/**
 * Business Entity
 * - One business has many services
 * - For backward compatibility with existing search/location logic,
 *   we keep a 1:1 mapping to Location via locationId.
 */
@Entity('businesses')
@Unique(['locationId'])
export class Business {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: false, name: 'ownerId' })
  ownerId!: string;

  @Column({ type: 'varchar', nullable: false })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  // Category key used by frontend (e.g. gym/spa/salon/repair)
  @Column({ type: 'varchar', length: 50, nullable: true })
  category?: string | null;

  @Column({ type: 'varchar', nullable: false })
  address!: string;

  @Column({ type: 'varchar', nullable: false })
  city!: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude!: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude!: number | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone?: string | null;

  @Column({
    type: 'enum',
    enum: ['active', 'flagged', 'inactive'],
    default: 'active',
    nullable: false,
    name: 'status',
  })
  status!: 'active' | 'flagged' | 'inactive';

  /**
   * Required business criteria (enforced in controller for new creations)
   * - employeesCount: number of employees/staff
   * - googleMapsUrl: link to Google Maps for the business address
   *
   * Keep nullable to avoid breaking existing rows; validation will require them for new businesses.
   */
  @Column({ type: 'int', nullable: true, name: 'employeesCount' })
  employeesCount?: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'googleMapsUrl' })
  googleMapsUrl?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'imageUrl' })
  imageUrl?: string | null;

  // Tie business to existing Location for search/geospatial features.
  @Column({ type: 'uuid', nullable: false, name: 'locationId' })
  locationId!: string;

  @ManyToOne(() => Location, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'locationId' })
  location!: Location;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
