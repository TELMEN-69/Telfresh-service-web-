import { Request, Response, NextFunction } from 'express';
import { AuthMiddleware } from './AuthMiddleware';
import { AppDataSource, Business } from '../../data-source';
import { User } from '../entities/User';
import { Service } from '../entities/Service';
import { isGmailAddress } from '../utils/emailValidation';

/**
 * Business Ownership Verification Middleware
 * Ensures that businessmen can only access/modify services they own
 * Should be applied to business service management routes
 */
export class BusinessOwnershipMiddleware {
  private authMiddleware = new AuthMiddleware();
  private userRepository = AppDataSource.getRepository(User);
  private serviceRepository = AppDataSource.getRepository(Service);

  /**
   * Middleware function to verify business ownership
   * First verifies JWT token and businessman role, then checks service ownership
   *
   * @param req - Express request object (expects serviceId in params)
   * @param res - Express response object
   * @param next - Express next middleware function
   */
  verifyOwnership = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // First, verify the token using existing auth middleware
      this.authMiddleware.verifyToken(req, res, async (err?: any) => {
        if (err || res.headersSent) {
          // If token verification failed, stop here
          return;
        }

        // Token is valid, get user ID from decoded token
        const decodedUser = (req as any).user;
        if (!decodedUser || !decodedUser.id) {
          return res.status(401).json({
            success: false,
            message: 'Invalid token payload',
          });
        }

        try {
          // Refresh user data from database
          const freshUser = await this.userRepository.findOne({
            where: { id: decodedUser.id },
            select: ['id', 'email', 'name', 'role'],
          });

          if (!freshUser) {
            return res.status(401).json({
              success: false,
              message: 'User not found',
            });
          }

          // Check if user has businessman role
          if (freshUser.role !== 'businessman') {
            return res.status(403).json({
              success: false,
              message: 'Access denied. Businessman privileges required.',
            });
          }

          // Enforce Gmail requirement for businessman
          if (!freshUser.email || !isGmailAddress(freshUser.email)) {
            return res.status(403).json({
              success: false,
              message: 'Бизнесийн данс үүсгэх/удирдахад Gmail хаяг шаардлагатай (ж: name@gmail.com).',
            });
          }

          // Get service ID from request params
          const serviceId = req.params.id || req.params.serviceId;
          if (!serviceId) {
            return res.status(400).json({
              success: false,
              message: 'Service ID is required',
            });
          }

          // Check if service exists and belongs to this businessman
          const service = await this.serviceRepository.findOne({
            where: { id: serviceId },
            select: ['id', 'businessId', 'locationId'],
          });

          if (!service) {
            return res.status(404).json({
              success: false,
              message: 'Service not found',
            });
          }

          // New logic: ownership is determined by Business.ownerId
          // Legacy fallback: if service.businessId is null, we assume Business.id == Location.id
          const candidateBusinessId = service.businessId ?? service.locationId;

          const businessRepository = AppDataSource.getRepository(Business);
          const business = await businessRepository.findOne({
            where: { id: candidateBusinessId, ownerId: freshUser.id },
            select: ['id', 'ownerId'],
          });

          if (!business) {
            return res.status(403).json({
              success: false,
              message: 'Access denied. You do not own this service.',
            });
          }

          // Attach fresh user data to request object
          (req as any).user = {
            id: freshUser.id,
            email: freshUser.email,
            name: freshUser.name,
            role: freshUser.role,
          };

          // User owns the service, proceed to next middleware
          next();
        } catch (dbError) {
          console.error('Database error in business ownership middleware:', dbError);
          return res.status(500).json({
            success: false,
            message: 'Internal server error',
          });
        }
      });
    } catch (error) {
      console.error('Business ownership middleware error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
    }
  };

  /**
   * Alternative method for routes that need to verify ownership of multiple services
   * or for business dashboard access (checks if user has any services)
   */
  verifyBusinessAccess = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // First, verify the token using existing auth middleware
      this.authMiddleware.verifyToken(req, res, async (err?: any) => {
        if (err || res.headersSent) {
          return;
        }

        const decodedUser = (req as any).user;
        if (!decodedUser || !decodedUser.id) {
          return res.status(401).json({
            success: false,
            message: 'Invalid token payload',
          });
        }

        try {
          const freshUser = await this.userRepository.findOne({
            where: { id: decodedUser.id },
            select: ['id', 'email', 'role'],
          });

          if (!freshUser) {
            return res.status(401).json({
              success: false,
              message: 'User not found',
            });
          }

          if (freshUser.role !== 'businessman') {
            return res.status(403).json({
              success: false,
              message: 'Access denied. Businessman privileges required.',
            });
          }

          // Enforce Gmail requirement for businessman
          if (!freshUser.email || !isGmailAddress(freshUser.email)) {
            return res.status(403).json({
              success: false,
              message: 'Бизнесийн данс үүсгэх/удирдахад Gmail хаяг шаардлагатай (ж: name@gmail.com).',
            });
          }

          // Check if businessman owns at least one business
          const businessCount = await AppDataSource.getRepository(Business).count({
            where: { ownerId: freshUser.id },
          });

          if (businessCount === 0) {
            return res.status(403).json({
              success: false,
              message: 'Access denied. No business services found.',
            });
          }

          (req as any).user = {
            id: freshUser.id,
            email: freshUser.email,
            name: freshUser.name,
            role: freshUser.role,
          };

          next();
        } catch (dbError) {
          console.error('Database error in business access middleware:', dbError);
          return res.status(500).json({
            success: false,
            message: 'Internal server error',
          });
        }
      });
    } catch (error) {
      console.error('Business access middleware error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
    }
  };
}
