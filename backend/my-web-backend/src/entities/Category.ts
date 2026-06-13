import 'reflect-metadata';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Service } from './Service';
import { UserInterest } from './UserInterest';

export type CategoryStatus = 'active' | 'inactive';

/**
 * Category Entity - Represents a service category (e.g., Sports, Beauty, Food)
 * Relationships:
 *   - 1:N with Service (one category has many services)
 *   - 1:N with UserInterest (one category is interested by many users)
 */
@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true, nullable: false })
  name!: string;

  @Column({ type: 'varchar', unique: true, nullable: true })
  slug!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', nullable: true })
  icon!: string | null;

  @Column({
    type: 'enum',
    enum: ['active', 'inactive'],
    default: 'active',
    nullable: false,
  })
  status!: CategoryStatus;

  @Column({ type: 'boolean', default: true, nullable: false })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @OneToMany(() => Service, (service) => service.category, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  services!: Service[];

  @OneToMany(() => UserInterest, (interest) => interest.category, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  interests!: UserInterest[];
}
