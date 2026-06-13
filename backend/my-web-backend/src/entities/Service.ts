import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Category } from './Category';
import { Location } from './Location';
import { Review } from './Review';
import { Favorite } from './Favorite';
import { Booking } from './Booking';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', nullable: false })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false, default: 0 })
  price!: string;

  @Column({ type: 'integer', nullable: false, default: 60 })
  duration!: number;

  @Column({ type: 'uuid', nullable: false })
  categoryId!: string;

  @Column({ type: 'uuid', nullable: false })
  locationId!: string;

  // New: link service to a Business (businesses table).
  // Nullable for backward compatibility while backfilling existing rows.
  @Column({ type: 'uuid', nullable: true, name: 'businessId' })
  businessId!: string | null;

  @Column({ type: 'boolean', default: false, nullable: false })
  isApproved!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  approvedBy!: string | null;

  @Column({ type: 'simple-array', nullable: true })
  photos?: string[] | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'imageUrl' })
  imageUrl?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'coverImage' })
  coverImage?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'photo' })
  photo?: string | null;

  @Column({ type: 'simple-array', nullable: true })
  amenities?: string[] | null;

  @Column({ type: 'json', nullable: true, name: 'workinghours' })
  workingHours?: Record<string, { open: string; close: string }> | string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address?: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone?: string | null;

  @Column({ type: 'simple-array', nullable: true })
  gallery?: string[] | null;

  @Column({ type: 'json', nullable: true, name: 'packages' })
  packages?: unknown[] | null;

  @Column({ type: 'json', nullable: true, name: 'staff' })
  staff?: unknown[] | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => Category, (category) => category.services, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'categoryId' })
  category!: Category;

  @ManyToOne(() => Location, (location) => location.services, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'locationId' })
  location!: Location;


  @OneToMany(() => Review, (review) => review.service, { cascade: true, onDelete: 'CASCADE' })
  reviews!: Review[];

  @OneToMany(() => Favorite, (favorite) => favorite.service, { cascade: true, onDelete: 'CASCADE' })
  favorites!: Favorite[];

  @OneToMany(() => Booking, (booking) => booking.service, { cascade: true, onDelete: 'CASCADE' })
  bookings!: Booking[];
}
