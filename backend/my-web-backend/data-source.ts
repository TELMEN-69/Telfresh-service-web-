import 'reflect-metadata';
import path from 'path';
import { DataSource } from 'typeorm';
import { User } from './src/entities/User';
import { Category } from './src/entities/Category';
import { Service } from './src/entities/Service';
import { Location } from './src/entities/Location';
import { UserInterest } from './src/entities/UserInterest';
import { Review } from './src/entities/Review';
import { Favorite } from './src/entities/Favorite';
import { Booking } from './src/entities/Booking';
import { UserActivity } from './src/entities/UserActivity';
import { RecommendationLog } from './src/entities/RecommendationLog';
import { AdminRequest } from './src/entities/AdminRequest';
import { Business } from './src/entities/Business';
import { TeamMember } from './src/entities/TeamMember';
import { WorkShift } from './src/entities/WorkShift';
import { Promotion } from './src/entities/Promotion';
import { CustomerFollowing } from './src/entities/CustomerFollowing';
import { PromotionNotification } from './src/entities/PromotionNotification';
import { ServiceApprovalNotification } from './src/entities/ServiceApprovalNotification';
import { Notification } from './src/entities/Notification';
import { SystemSetting } from './src/entities/SystemSetting';
import { Advertisement } from './src/entities/Advertisement';
import { SupportRequest } from './src/entities/SupportRequest';

// Load environment variables
import * as dotenv from 'dotenv';
dotenv.config();

const migrationsPath = __filename.endsWith('.js')
  ? path.join(__dirname, 'src/database/migrations/*.js')
  : path.join(__dirname, 'src/database/migrations/*.ts');

/**
 * TypeORM Data Source Configuration
 * Configures the connection to PostgreSQL database and registers all entities
 */
if (!Business) {
  throw new Error('Business entity import is undefined. Check src/entities/Business.ts export/import.');
}

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  synchronize: true,
  logging: process.env.NODE_ENV === 'development',
  entities: [
    User,
    Category,
    Service,
    Location,
    Business,
    UserInterest,
    Review,
    Favorite,
    Booking,
    UserActivity,
    RecommendationLog,
    AdminRequest,
    TeamMember,
    WorkShift,
    Promotion,
    CustomerFollowing,
    PromotionNotification,
    ServiceApprovalNotification,
    Notification,
    SystemSetting,
    Advertisement,
    SupportRequest,
  ],
  migrations: [migrationsPath],
  subscribers: [],
});

export { Business };
