import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import * as dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { AppDataSource, Business } from '../data-source';
import { User } from './entities/User';
import { Location } from './entities/Location';
import { FavoriteController } from './controllers/FavoriteController';
import { ReviewController } from './controllers/ReviewController';
import { BookingController } from './controllers/BookingController';
import { SearchController } from './controllers/SearchController';
import { AuthController } from './controllers/AuthController';
import { RecommendationController } from './controllers/RecommendationController';
import { ServiceController } from './controllers/ServiceController';
import { AnalyticsController } from './controllers/AnalyticsController';
import { AdminController } from './controllers/AdminController';
import { AdminManagementController } from './controllers/AdminManagementController';
import { ServiceService } from './services/ServiceService';
import { AdminRequestController } from './controllers/AdminRequestController';
import { ProfileController } from './controllers/ProfileController';
import { PromotionController } from './controllers/PromotionController';
import { CustomerFollowingController } from './controllers/CustomerFollowingController';
import { ServiceApprovalNotificationController } from './controllers/ServiceApprovalNotificationController';
import { NotificationController } from './controllers/NotificationController';
import { SupportRequestController } from './controllers/SupportRequestController';
import { AdminMiddleware } from './middleware/AdminMiddleware';
import { BusinessOwnershipMiddleware } from './middleware/BusinessOwnershipMiddleware';
import { CategoryController } from './controllers/CategoryController';
import { LocationController } from './controllers/LocationController';
import { Category } from './entities/Category';
import { BusinessController } from './controllers/BusinessController';
import { UserInterestController } from './controllers/UserInterestController';
import { UserActivityController } from './controllers/UserActivityController';
import { TeamController } from './controllers/TeamController';
import { BusinessSegmentsController } from './controllers/BusinessSegmentsController';
import { WorkShiftController } from './controllers/WorkShiftController';
import { AuthMiddleware } from './middleware/AuthMiddleware';
import {
  validateUserRegistration,
  validateUserLogin,
  validateServiceCreation,
  validateServiceUpdate,
  validateReviewCreation,
  validateBookingCreation,
  validateProfileUpdate,
  validateUserInterests,
  validateUUIDParam,
  validateCategoryIdParam
} from './middleware/ValidationMiddleware';
import { Service } from './entities/Service';
import { uploadImageToCloudinary } from './utils/cloudinaryUpload';

// Load environment variables from .env file
dotenv.config();

// Validate required environment variables
const requiredEnvVars = [
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'JWT_SECRET',
  'PORT',
];

const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error('\n❌ CRITICAL: Missing required environment variables:');
  missingEnvVars.forEach(envVar => {
    console.error(`   - ${envVar}`);
  });
  console.error('\nPlease create a .env file with all required variables.');
  console.error('See .env.example for template: cp .env.example .env\n');
  process.exit(1);
}

console.log('✅ Environment variables validated successfully');

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Telfresh AI Recommendation API',
      version: '1.0.0',
      description: 'AI-powered service recommendation platform with personalized suggestions',
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/index.ts', './src/controllers/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Initialize Express application
const app = express();

// Swagger UI
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Get port from environment or use default
const PORT = process.env.PORT || 3001;

/**
 * Middleware Setup
 */
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin.startsWith('http://localhost')) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

/**
 * Rate Limiting
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const publicPaths = new Set([
      '/api/health',
      '/api/businesses',
      '/api/businesses/map',
      '/api/categories',
      '/api/public/categories',
    ]);

    return publicPaths.has(req.path);
  },
});

app.use('/api/', generalLimiter);

/**
 * Controllers
 */
const authController = new AuthController();
const recommendationController = new RecommendationController();
const serviceController = new ServiceController();
const serviceService = new ServiceService();
const favoriteController = new FavoriteController();
const reviewController = new ReviewController();
const bookingController = new BookingController();
const analyticsController = new AnalyticsController();
const searchController = new SearchController();
const userInterestController = new UserInterestController();
const userActivityController = new UserActivityController();
const categoryController = new CategoryController();
const locationController = new LocationController();
const businessController = new BusinessController();
const businessSegmentsController = new BusinessSegmentsController();
const authMiddleware = new AuthMiddleware();
const adminController = new AdminController();
const adminManagementController = new AdminManagementController();
const adminRequestController = new AdminRequestController();
const adminMiddleware = new AdminMiddleware();
const businessOwnershipMiddleware = new BusinessOwnershipMiddleware();

const teamController = new TeamController();
const workShiftController = new WorkShiftController();
// Controllers
const profileController = new ProfileController();
const promotionController = new PromotionController();
const customerFollowingController = new CustomerFollowingController();
const serviceApprovalNotificationController = new ServiceApprovalNotificationController();
const notificationController = new NotificationController();
const supportRequestController = new SupportRequestController();

async function ensureUserIsActiveColumn() {
  const existing = await AppDataSource.query(
    `SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'isActive' LIMIT 1`
  );

  if (Array.isArray(existing) && existing.length > 0) {
    return;
  }

  await AppDataSource.query(
    `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "isActive" boolean NOT NULL DEFAULT true`
  );

  const legacyColumnChecks = ['isactive', 'is_active'];
  for (const candidate of legacyColumnChecks) {
    const rows = await AppDataSource.query(
      `SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = '${candidate}' LIMIT 1`
    );

    if (Array.isArray(rows) && rows.length > 0) {
      await AppDataSource.query(`UPDATE "users" SET "isActive" = COALESCE("${candidate}", true)`);
      break;
    }
  }
}

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9а-яөүө\s-]/gi, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function ensureCategorySlugs() {
  const categoryRepository = AppDataSource.getRepository(Category);
  const categories = await categoryRepository.find({
    order: { createdAt: 'ASC' },
  });

  if (categories.length === 0) {
    return;
  }

  const usedSlugs = new Set<string>(
    categories
      .map((category) => category.slug?.trim())
      .filter((slug): slug is string => !!slug && slug.length > 0),
  );

  for (const category of categories) {
    if (category.slug && category.slug.trim().length > 0) {
      continue;
    }

    const baseSlug = toSlug(category.name) || category.id.slice(0, 8);
    let nextSlug = baseSlug;
    let suffix = 2;

    while (usedSlugs.has(nextSlug)) {
      nextSlug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    category.slug = nextSlug;
    usedSlugs.add(nextSlug);
    await categoryRepository.save(category);
  }
}

/**
 * Routes
 */

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Telfresh API is running', timestamp: new Date().toISOString() });
});

 // Auth
app.post('/api/auth/register', authController.register.bind(authController));
app.post('/api/auth/login', authController.login.bind(authController));
app.post('/api/auth/logout', authController.logout.bind(authController));
app.post('/api/auth/forgot-password', authController.forgotPassword.bind(authController));
app.post('/api/auth/reset-password', authController.resetPassword.bind(authController));
app.get('/api/auth/google', authController.googleAuth.bind(authController));
app.get('/api/auth/google/callback', authController.googleCallback.bind(authController));
app.get('/api/auth/verify-role', authMiddleware.verifyToken, authController.verifyRole.bind(authController));
app.get('/api/auth/refresh-session', authMiddleware.verifyToken, authController.refreshSession.bind(authController));

app.post('/api/services', authMiddleware.verifyToken, validateServiceCreation, async (req, res) => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const body = req.body as any;
    const { locationId, businessId } = body as { locationId?: string; businessId?: string };

    if (!locationId && !businessId) {
      return res.status(400).json({
        success: false,
        message: 'Business ID or Location ID is required',
      });
    }

    const businessRepository = AppDataSource.getRepository(Business);
    const locationRepository = AppDataSource.getRepository(Location);
    const categoryRepository = AppDataSource.getRepository(Category);

    let resolvedBusinessId: string | null = null;
    let resolvedLocationId: string | null = null;
    let resolvedCategoryId: string | null = null;

    const looksLikeUuid = (value: unknown): value is string =>
      typeof value === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

    const categoryKeyToNames: Record<string, string[]> = {
      gym: ['Sports & Fitness'],
      spa: ['Beauty & Wellness'],
      salon: ['Hair Salons', 'Beauty & Wellness'],
      'hair-salon': ['Hair Salons'],
      'nail-salon': ['Beauty & Wellness'],
      repair: ['Repair & Services'],
      yoga: ['Yoga & Meditation'],
      pilates: ['Pilates & Fitness'],
      massage: ['Massage & Wellness'],
      restaurant: ['Food & Dining'],
    };

    const resolveCategoryId = async (value: unknown): Promise<string | null> => {
      if (value === null || value === undefined) return null;

      const raw = String(value).trim();
      if (!raw) return null;

      if (looksLikeUuid(raw)) return raw;

      const directMatch = await categoryRepository.findOne({
        where: { name: raw },
        select: ['id'],
      });

      if (directMatch) return directMatch.id;

      const normalizedKey = String(raw).toLowerCase();
      const mappedNames =
        categoryKeyToNames[normalizedKey as keyof typeof categoryKeyToNames] ?? [];

      for (const categoryName of mappedNames) {
        const mappedMatch = await categoryRepository.findOne({
          where: { name: categoryName },
          select: ['id'],
        });

        if (mappedMatch) return mappedMatch.id;
      }

      return null;
    };

    if (businessId) {
      const business = await businessRepository.findOne({
        where: { id: businessId, ownerId: userId },
        select: ['id', 'locationId'],
      });

      if (!business) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only create services for your own business.',
        });
      }

      resolvedBusinessId = business.id;
      resolvedLocationId = business.locationId;
    } else {
      const location = await locationRepository.findOne({
        where: { id: locationId, ownerId: userId },
        select: ['id'],
      });

      if (!location) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only create services for your own business location.',
        });
      }

      resolvedLocationId = location.id;

      // Optional: if Business row exists for this Location, link it.
      const existingBusiness = await businessRepository.findOne({
        where: { locationId: location.id },
        select: ['id'],
      });

      resolvedBusinessId = existingBusiness ? existingBusiness.id : null;
    }

    resolvedCategoryId = await resolveCategoryId(body.categoryId);

    if (!resolvedCategoryId) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported categoryId value',
      });
    }

    const duration = Number(body.duration);
    if (!Number.isFinite(duration) || !Number.isInteger(duration) || duration < 15 || duration > 600000) {
      return res.status(400).json({
        success: false,
        message: 'Duration must be a positive integer (min 15 minutes)',
      });
    }

    // Upload service photos (frontend sends data:image/...;base64,...)
    const photosInput: unknown = body.photos;
    const galleryInput: unknown = body.gallery;

    if (Array.isArray(photosInput) && photosInput.length > 0) {
      const uploadedPhotos = await Promise.all(
        photosInput.map((p) =>
          uploadImageToCloudinary(String(p), {
            folder: 'services',
            optimize: true,
            maxWidth: 1800,
          })
        )
      );

      body.photos = uploadedPhotos;
      // If frontend sent image as base64 too, keep it consistent with first photo
      if (Array.isArray(body.photos) && body.photos.length > 0) {
        body.image = body.photos[0];
      }
    }

    if (Array.isArray(galleryInput) && galleryInput.length > 0) {
      const uploadedGallery = await Promise.all(
        galleryInput.map((p) =>
          uploadImageToCloudinary(String(p), {
            folder: 'services',
            optimize: true,
            maxWidth: 1800,
          })
        )
      );

      body.gallery = uploadedGallery;
    }

    const serviceRepository = AppDataSource.getRepository(Service);

    // Force approval fields off - admin approval controls visibility
    const service = serviceRepository.create({
      ...body,
      duration,
      categoryId: resolvedCategoryId,
      locationId: resolvedLocationId as string,
      businessId: resolvedBusinessId,
      isApproved: false,
      approvedAt: null,
      approvedBy: null,
    });

    await serviceRepository.save(service);

    return res.status(201).json({ success: true, data: { service } });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/services', async (req, res) => {
  try {
    const businessId =
      typeof req.query.businessId === 'string' && req.query.businessId.trim().length > 0
        ? req.query.businessId
        : undefined;

    const services = await serviceService.getServices(businessId);
    res.json({ success: true, data: { services } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/services/:id', (req, res) => serviceController.getServiceById(req, res));

app.put('/api/services/:id', authMiddleware.verifyToken, async (req, res) => {
  try {
    const userId = (req as any).user?.id as string | undefined;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const service = await serviceService.updateService(req.params.id, userId, req.body);
    return res.status(200).json({
      success: true,
      data: { service },
    });
  } catch (error: any) {
    const status = typeof error?.status === 'number' ? error.status : 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to update service',
    });
  }
});

app.delete('/api/services/:id', authMiddleware.verifyToken, async (req, res) => {
  try {
    const userId = (req as any).user?.id as string | undefined;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    await serviceService.deleteService(req.params.id, userId);
    return res.status(200).json({
      success: true,
      message: 'Service deleted successfully',
    });
  } catch (error: any) {
    const status = typeof error?.status === 'number' ? error.status : 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to delete service',
    });
  }
});

/**
 * Locations (used as business UUID for service creation)
 * POST /api/locations
 */
app.post('/api/locations', authMiddleware.verifyToken, (req, res) =>
  locationController.createLocation(req, res),
);

 // Public business directory
app.get('/api/businesses', (req, res) =>
  businessController.getPublicBusinesses(req, res),
);

// Current user businesses (businesses owned by the logged-in businessman)
app.get('/api/businesses/me', authMiddleware.verifyToken, (req, res) =>
  businessController.getMyBusinesses(req, res),
);

// Public map-ready businesses
app.get('/api/businesses/map', (req, res) =>
  businessController.getPublicBusinessesForMap(req, res),
);

app.get('/api/businesses/:id', authMiddleware.verifyTokenOptional, (req, res) =>
  businessController.getBusinessById(req, res),
);

// Business segments (for marketing tools / CRM segmentation)
app.get(
  '/api/businesses/:businessId/segments',
  businessOwnershipMiddleware.verifyBusinessAccess,
  (req, res) => businessSegmentsController.getBusinessSegments(req, res)
);

/* Promotions */

// Shared business owner APIs
app.get('/api/promotions/my', authMiddleware.verifyToken, (req, res) => promotionController.listMyPromotions(req, res));
app.post('/api/promotions', authMiddleware.verifyToken, (req, res) => promotionController.createMyPromotion(req, res));
app.put('/api/promotions/:promotionId', authMiddleware.verifyToken, (req, res) => promotionController.updateMyPromotion(req, res));
app.delete('/api/promotions/:promotionId', authMiddleware.verifyToken, (req, res) => promotionController.deleteMyPromotion(req, res));
app.get('/api/promotions/:promotionId/public', promotionController.getPublicBusinessPromotions.bind(promotionController));

// Legacy business-scoped APIs kept for backward compatibility
app.post(
  '/api/businesses/:businessId/promotions',
  authMiddleware.verifyToken,
  promotionController.createPromotion
);

app.get(
  '/api/businesses/:businessId/promotions',
  authMiddleware.verifyToken,
  promotionController.listBusinessPromotions
);

app.get(
  '/api/businesses/:businessId/promotions/public',
  promotionController.getPublicBusinessPromotions
);

app.put(
  '/api/businesses/:businessId/promotions/:promotionId',
  authMiddleware.verifyToken,
  promotionController.updatePromotion
);

app.delete(
  '/api/businesses/:businessId/promotions/:promotionId',
  authMiddleware.verifyToken,
  promotionController.deletePromotion
);

// Admin promotion management
app.get('/api/admin/promotions', adminMiddleware.verifyAdmin, (req, res) => promotionController.adminListPromotions(req, res));
app.post('/api/admin/promotions', adminMiddleware.verifyAdmin, (req, res) => promotionController.adminCreatePromotion(req, res));
app.put('/api/admin/promotions/:id', adminMiddleware.verifyAdmin, (req, res) => promotionController.adminUpdatePromotion(req, res));
app.patch('/api/admin/promotions/:id/approve', adminMiddleware.verifyAdmin, (req, res) => promotionController.approvePromotion(req, res));
app.patch('/api/admin/promotions/:id/reject', adminMiddleware.verifyAdmin, (req, res) => promotionController.rejectPromotion(req, res));
app.delete('/api/admin/promotions/:id', adminMiddleware.verifyAdmin, (req, res) => promotionController.adminDeletePromotion(req, res));

app.get(
  '/api/notifications/me',
  authMiddleware.verifyToken,
  notificationController.getMyNotifications
);

app.get(
  '/api/notifications/unread-count',
  authMiddleware.verifyToken,
  notificationController.getUnreadCount
);

app.patch(
  '/api/notifications/:notificationId/read',
  authMiddleware.verifyToken,
  notificationController.markNotificationAsRead
);

app.patch(
  '/api/notifications/read-all',
  authMiddleware.verifyToken,
  notificationController.markAllNotificationsAsRead
);

// Backward-compatible aliases for existing clients
app.put(
  '/api/notifications/:notificationId/read',
  authMiddleware.verifyToken,
  notificationController.markNotificationAsRead
);

app.put(
  '/api/notifications/read-all',
  authMiddleware.verifyToken,
  notificationController.markAllNotificationsAsRead
);

// Customer notifications
app.get(
  '/api/notifications/promotions/me',
  authMiddleware.verifyToken,
  promotionController.getMyPromotionNotifications
);

app.put(
  '/api/notifications/promotions/:notificationId/read',
  authMiddleware.verifyToken,
  promotionController.markPromotionNotificationAsRead
);

app.put(
  '/api/notifications/promotions/read-all',
  authMiddleware.verifyToken,
  promotionController.markAllPromotionNotificationsAsRead
);

// Service approval notifications (admin approves newly created services)
app.get(
  '/api/notifications/services/me',
  authMiddleware.verifyToken,
  serviceApprovalNotificationController.getMyServiceApprovalNotifications
);

app.put(
  '/api/notifications/services/:notificationId/read',
  authMiddleware.verifyToken,
  serviceApprovalNotificationController.markServiceApprovalNotificationAsRead
);

app.put(
  '/api/notifications/services/read-all',
  authMiddleware.verifyToken,
  serviceApprovalNotificationController.markAllServiceApprovalNotificationsAsRead
);

// Customer follow businesses (❤️)
app.post(
  '/api/businesses/:businessId/follow',
  authMiddleware.verifyToken,
  customerFollowingController.followBusiness
);

app.delete(
  '/api/businesses/:businessId/follow',
  authMiddleware.verifyToken,
  customerFollowingController.unfollowBusiness
);

app.get(
  '/api/businesses/:businessId/follow/check',
  authMiddleware.verifyToken,
  customerFollowingController.checkFollowing
);

 // Categories
app.get('/api/categories', (req, res) => categoryController.getPublicCategories(req, res));
app.get('/api/public/categories', (req, res) => categoryController.getPublicCategories(req, res));
app.get('/api/categories/:id', (req, res) => categoryController.getCategoryById(req, res));

// Admin category management
app.get('/api/admin/categories', adminMiddleware.verifyAdmin, (req, res) => categoryController.getAdminCategories(req, res));
app.get('/api/admin/categories/:id', adminMiddleware.verifyAdmin, (req, res) => categoryController.getCategoryById(req, res));
app.post('/api/admin/categories', adminMiddleware.verifyAdmin, (req, res) => categoryController.createCategory(req, res));
app.put('/api/admin/categories/:id', adminMiddleware.verifyAdmin, (req, res) => categoryController.updateCategory(req, res));
app.delete('/api/admin/categories/:id', adminMiddleware.verifyAdmin, (req, res) => categoryController.deleteCategory(req, res));

 // Team (Ажилчид)
app.get('/api/team', authMiddleware.verifyToken, (req, res) =>
  teamController.getTeamMembers(req, res),
);
app.get('/api/team/my-business', authMiddleware.verifyToken, (req, res) =>
  teamController.getTeamMembers(req, res),
);
app.get('/api/team/:businessId', authMiddleware.verifyToken, (req, res) =>
  teamController.getTeamMembers(req, res),
);
app.post('/api/team', authMiddleware.verifyToken, (req, res) =>
  teamController.createTeamMember(req, res),
);
app.put('/api/team/:id', authMiddleware.verifyToken, (req, res) =>
  teamController.updateTeamMember(req, res),
);
app.delete('/api/team/:id', authMiddleware.verifyToken, (req, res) =>
  teamController.deleteTeamMember(req, res),
);

// Shifts (Ажлын хуваарь)
app.get('/api/shifts', authMiddleware.verifyToken, (req, res) =>
  workShiftController.getShiftsForBusiness(req, res),
);
app.get('/api/shifts/my-business', authMiddleware.verifyToken, (req, res) =>
  workShiftController.getShiftsForBusiness(req, res),
);
app.get('/api/shifts/:businessId', authMiddleware.verifyToken, (req, res) =>
  workShiftController.getShiftsForBusiness(req, res),
);
app.post('/api/shifts', authMiddleware.verifyToken, (req, res) =>
  workShiftController.createShift(req, res),
);
app.put('/api/shifts/:id', authMiddleware.verifyToken, (req, res) =>
  workShiftController.updateShift(req, res),
);
app.delete('/api/shifts/:id', authMiddleware.verifyToken, (req, res) =>
  workShiftController.deleteShift(req, res),
);

// Admin (RBAC + approvals)
app.put('/api/admin/users/:id/role', adminMiddleware.verifyAdmin, (req, res) => adminController.changeUserRole(req, res));

app.get('/api/admin/services', adminMiddleware.verifyAdmin, (req, res) => adminController.getAllServices(req, res));
app.get('/api/admin/services/pending', adminMiddleware.verifyAdmin, (req, res) => adminController.getPendingServices(req, res));
app.put('/api/admin/services/:id/approve', adminMiddleware.verifyAdmin, (req, res) => adminController.approveService(req, res));
app.delete('/api/admin/services/:id/reject', adminMiddleware.verifyAdmin, (req, res) => adminController.rejectService(req, res));

app.get('/api/admin/stats', adminMiddleware.verifyAdmin, (req, res) => adminController.getDashboardStats(req, res));

// New admin management API
app.get('/api/admin/dashboard', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.getDashboard(req, res));
app.get('/api/admin/reports', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.getReports(req, res));

app.get('/api/admin/service-places', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.getServicePlaces(req, res));
app.post('/api/admin/service-places', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.createServicePlace(req, res));
app.put('/api/admin/service-places/:id', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.updateServicePlace(req, res));
app.delete('/api/admin/service-places/:id', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.deleteServicePlace(req, res));
app.patch('/api/admin/service-places/:id/status', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.updateServicePlaceStatus(req, res));
app.patch('/api/admin/service-places/:id/flag', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.updateServicePlaceFlag(req, res));

app.get('/api/admin/users/detail/:id', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.getUserById(req, res));
app.get('/api/admin/users', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.getUsers(req, res));
app.patch('/api/admin/users/:id/status', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.updateUserStatus(req, res));
app.delete('/api/admin/users/:id', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.deleteUser(req, res));

app.get('/api/admin/advertisements', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.getAdvertisements(req, res));
app.post('/api/admin/advertisements', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.createAdvertisement(req, res));
app.patch('/api/admin/advertisements/:id/status', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.updateAdvertisementStatus(req, res));
app.patch('/api/admin/advertisements/:id/approve', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.approveAdvertisement(req, res));
app.put('/api/admin/advertisements/:id', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.updateAdvertisement(req, res));
app.delete('/api/admin/advertisements/:id', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.deleteAdvertisement(req, res));

app.get('/api/admin/settings', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.getSettings(req, res));
app.put('/api/admin/settings', adminMiddleware.verifyAdmin, (req, res) => adminManagementController.updateSettings(req, res));

// Analytics (admin only)
app.get('/api/analytics/dashboard', adminMiddleware.verifyAdmin, (req, res) => analyticsController.getDashboardOverview(req, res));
app.get('/api/analytics/categories', adminMiddleware.verifyAdmin, (req, res) => analyticsController.getPopularCategories(req, res));
app.get('/api/analytics/services', adminMiddleware.verifyAdmin, (req, res) => analyticsController.getTopServices(req, res));
app.get('/api/analytics/engagement', adminMiddleware.verifyAdmin, (req, res) => analyticsController.getUserEngagement(req, res));
app.get('/api/analytics/recommendations', adminMiddleware.verifyAdmin, (req, res) => analyticsController.getRecommendationPerformance(req, res));
app.get('/api/analytics/bookings', adminMiddleware.verifyAdmin, (req, res) => analyticsController.getBookingTrends(req, res));

app.post('/api/support/requests', authMiddleware.verifyToken, (req, res) => supportRequestController.submitRequest(req, res));
app.post('/api/support/requests/business-upgrade', authMiddleware.verifyToken, (req, res) => supportRequestController.createBusinessUpgradeRequest(req, res));
app.get('/api/support/my-requests', authMiddleware.verifyToken, (req, res) => supportRequestController.getMyRequests(req, res));
app.get('/api/support/requests/:id', authMiddleware.verifyToken, (req, res) => supportRequestController.getMyRequestById(req, res));
app.patch('/api/support/requests/:id/read', authMiddleware.verifyToken, (req, res) => supportRequestController.markMyRequestRead(req, res));

app.get('/api/admin/support/requests', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.getAdminRequests(req, res));
app.get('/api/admin/support/requests/:id', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.getAdminRequestById(req, res));
app.patch('/api/admin/support/requests/:id/read', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.markAdminRead(req, res));
app.patch('/api/admin/support/requests/:id/reply', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.replyToRequest(req, res));
app.patch('/api/admin/support/requests/:id/approve', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.approveBusinessUpgrade(req, res));
app.patch('/api/admin/support/requests/:id/reject', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.rejectBusinessUpgrade(req, res));
app.patch('/api/admin/support/requests/:id/status', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.updateStatus(req, res));
app.delete('/api/admin/support/requests/:id', adminMiddleware.verifyAdmin, (req, res) => supportRequestController.deleteRequest(req, res));

// Admin requests (user submit / admin approve)
app.post('/api/admin-requests', authMiddleware.verifyToken, (req, res) => adminRequestController.submitRequest(req, res));
app.get('/api/admin/requests', adminMiddleware.verifyAdmin, (req, res) => adminRequestController.getRequests(req, res));
app.put('/api/admin/requests/:id', adminMiddleware.verifyAdmin, (req, res) => adminRequestController.updateRequest(req, res));

  // Current user admin requests (user view)
app.get('/api/me/admin-requests', authMiddleware.verifyToken, (req, res) => adminRequestController.getMyRequests(req, res));

/**
 * User interests
 */
app.get('/api/users/me/interests', authMiddleware.verifyToken, (req, res) =>
  userInterestController.getMyInterests(req, res)
);
app.put(
  '/api/users/me/interests',
  authMiddleware.verifyToken,
  validateUserInterests,
  (req, res) => userInterestController.updateMyInterests(req, res)
);

// Legacy compatibility routes
app.get('/api/user-interests', authMiddleware.verifyToken, (req, res) =>
  userInterestController.getUserInterests(req, res)
);
app.post('/api/user-interests', authMiddleware.verifyToken, validateUserInterests, (req, res) =>
  userInterestController.setUserInterests(req, res)
);
app.post('/api/user-interests/:categoryId', authMiddleware.verifyToken, (req, res) =>
  userInterestController.addInterest(req, res)
);
app.delete('/api/user-interests/:categoryId', authMiddleware.verifyToken, (req, res) =>
  userInterestController.removeInterest(req, res)
);

/**
 * User activity (for recommendations/trending/analytics)
 */
app.get('/api/user-activity', authMiddleware.verifyToken, (req, res) => userActivityController.getUserActivity(req, res));
app.post('/api/user-activity', authMiddleware.verifyToken, (req, res) => userActivityController.logUserActivity(req, res));

/**
 * Recommendations, Favorites, Reviews, Bookings, Analytics, Search, Profile гэх мэт бусад route-ууд (өмнөхтэй ижил)
 */
app.get('/api/recommendations', authMiddleware.verifyTokenOptional, (req, res) =>
  recommendationController.getRecommendations(req, res)
);
app.post('/api/favorites', authMiddleware.verifyToken, (req, res) => favoriteController.addFavorite(req, res));
app.get('/api/favorites', authMiddleware.verifyToken, (req, res) => favoriteController.getUserFavorites(req, res));
app.get('/api/favorites/me', authMiddleware.verifyToken, (req, res) => favoriteController.getMyFavorites(req, res));
app.get('/api/favorites/check/:serviceId', authMiddleware.verifyToken, (req, res) =>
  favoriteController.checkFavorite(req, res)
);
app.get('/api/favorites/business/:businessId/check', authMiddleware.verifyToken, (req, res) =>
  favoriteController.checkBusinessFavorite(req, res)
);
app.post('/api/favorites/business/:businessId', authMiddleware.verifyToken, (req, res) =>
  favoriteController.addBusinessFavorite(req, res)
);
app.delete('/api/favorites/:serviceId', authMiddleware.verifyToken, (req, res) =>
  favoriteController.removeFavorite(req, res)
);
app.delete('/api/favorites/business/:businessId', authMiddleware.verifyToken, (req, res) =>
  favoriteController.removeBusinessFavorite(req, res)
);
app.post('/api/reviews', authMiddleware.verifyToken, (req, res) => reviewController.addReview(req, res));
app.post('/api/bookings', authMiddleware.verifyToken, (req, res) => bookingController.createBooking(req, res));
app.get('/api/bookings', authMiddleware.verifyToken, (req, res) => bookingController.getUserBookings(req, res));
app.get('/api/bookings/:bookingId', authMiddleware.verifyToken, (req, res) => bookingController.getBookingById(req, res));
app.get('/api/bookings/slots/:serviceId', authMiddleware.verifyToken, (req, res) => bookingController.getAvailableSlots(req, res));
app.patch('/api/bookings/:bookingId/reschedule', authMiddleware.verifyToken, (req, res) => bookingController.rescheduleBooking(req, res));
app.put('/api/bookings/:bookingId/cancel', authMiddleware.verifyToken, (req, res) => bookingController.cancelBooking(req, res));
app.patch('/api/bookings/:bookingId/status', authMiddleware.verifyToken, (req, res) => bookingController.updateBookingStatusForBusinessOwner(req, res));
app.get('/api/bookings/service/:serviceId', authMiddleware.verifyToken, (req, res) => bookingController.getServiceBookings(req, res));
app.get('/api/profile', authMiddleware.verifyToken, (req, res) => profileController.getProfile(req, res));

app.put('/api/profile', authMiddleware.verifyToken, validateProfileUpdate, async (req, res) => {
  return profileController.updateProfile(req, res);
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('❌ Error:', err);
  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// Start Server
async function startServer() {
  try {
    await AppDataSource.initialize();
    await ensureUserIsActiveColumn();
    await ensureCategorySlugs();
    console.log('✓ Database connected successfully');

    const server = app.listen(PORT, () => {
      console.log(`\n🚀 Telfresh API running on http://localhost:${PORT}`);
      console.log('✓ Server ready\n');
    });

    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error?.code === 'EADDRINUSE') {
        console.error(
          `\n❌ Port ${PORT} is already in use.\n` +
            `   - If you already started the backend, stop the existing process.\n` +
            `   - Or set a different PORT in .env and restart.\n`
        );
        process.exit(1);
      }

      console.error('❌ Server failed to start:', error);
      process.exit(1);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export default app;
