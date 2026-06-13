import { body, param, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to handle validation errors
 */
export const handleValidationErrors = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: (error as any).path || (error as any).param,
        message: error.msg,
        value: (error as any).value
      }))
    });
  }
  next();
};

/**
 * Validation rules for user registration
 */
export const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),

  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),

  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),

  handleValidationErrors
];

/**
 * Validation rules for user login
 */
export const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  handleValidationErrors
];

/**
 * Validation rules for service creation
 */
export const validateServiceCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Service name must be between 2 and 100 characters'),

  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),

  body('duration')
    .custom((value) => {
      const parsed = typeof value === 'string' ? Number(value.trim()) : Number(value);
      return Number.isFinite(parsed) && Number.isInteger(parsed) && parsed >= 15 && parsed <= 600000;
    })
    .withMessage('Duration must be a positive integer (min 15 minutes)'),

  body('categoryId')
    .custom((value) => {
      const raw = String(value ?? '').trim();
      if (!raw) return false;

      const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw);
      if (looksLikeUuid) return true;

      const frontendCategoryKeys = new Set([
        'gym',
        'spa',
        'salon',
        'repair',
        'yoga',
        'pilates',
        'hair-salon',
        'nail-salon',
      ]);

      return frontendCategoryKeys.has(raw.toLowerCase());
    })
    .withMessage('Category ID must be a valid UUID or supported category key'),

  body('locationId')
    .optional()
    .isUUID()
    .withMessage('Location ID must be a valid UUID'),

  body('businessId')
    .optional()
    .isUUID()
    .withMessage('Business ID must be a valid UUID'),

  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),

  handleValidationErrors
];

/**
 * Validation rules for service update
 */
export const validateServiceUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Service name must be between 2 and 100 characters'),

  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),

  body('duration')
    .optional()
    .isInt({ min: 15, max: 600000 })
    .withMessage('Duration must be a positive integer (min 15 minutes)'),

  body('categoryId')
    .optional()
    .isUUID()
    .withMessage('Category ID must be a valid UUID'),

  body('locationId')
    .optional()
    .isUUID()
    .withMessage('Location ID must be a valid UUID'),

  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),

  handleValidationErrors
];

/**
 * Validation rules for review creation
 */
export const validateReviewCreation = [
  body('serviceId')
    .isUUID()
    .withMessage('Service ID must be a valid UUID'),

  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),

  body('comment')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters'),

  handleValidationErrors
];

/**
 * Validation rules for booking creation
 */
export const validateBookingCreation = [
  body('serviceId')
    .isUUID()
    .withMessage('Service ID must be a valid UUID'),

  body('bookingDate')
    .isISO8601()
    .withMessage('Booking date must be a valid ISO date'),

  handleValidationErrors
];

/**
 * Validation rules for user interests
 */
export const validateUserInterests = [
  body('categoryIds')
    .isArray({ min: 0, max: 10 })
    .withMessage('Category IDs must be an array with maximum 10 items'),

  body('categoryIds.*')
    .isUUID()
    .withMessage('Each category ID must be a valid UUID'),

  handleValidationErrors
];

/**
 * Validation rules for profile updates
 */
export const validateProfileUpdate = [
  body('name')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty'),

  body('phone')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 7, max: 25 })
    .withMessage('Phone number must be between 7 and 25 characters'),

  body('avatar')
    .optional()
    .isString()
    .custom((value) => {
      const v = String(value);

      // Allow data URL uploads from frontend (data:image/...;base64,...)
      if (v.startsWith('data:image/') && v.includes(';base64,')) return true;

      // Allow normal http(s) URLs
      try {
        const url = new URL(v);
        return url.protocol === 'http:' || url.protocol === 'https:';
      } catch {
        return false;
      }
    })
    .withMessage('Avatar must be a valid URL or data:image/...;base64,...'),

  handleValidationErrors
];

/**
 * Validation rules for UUID parameters
 */
export const validateUUIDParam = [
  param('id')
    .isUUID()
    .withMessage('ID must be a valid UUID'),

  handleValidationErrors
];

export const validateCategoryIdParam = [
  param('categoryId')
    .isUUID()
    .withMessage('Category ID must be a valid UUID'),

  handleValidationErrors
];
