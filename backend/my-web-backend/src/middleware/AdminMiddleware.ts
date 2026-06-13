import { Request, Response, NextFunction } from 'express';
import { AuthMiddleware } from './AuthMiddleware';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';

/**
 * Admin Authentication Middleware
 * Verifies JWT token, refreshes user state from database, and checks admin role
 * Should be applied to admin-only routes
 */
export class AdminMiddleware {
  private authMiddleware = new AuthMiddleware();
  private userRepository = AppDataSource.getRepository(User);

  /**
   * Middleware function to verify admin access
   * First verifies JWT token, then refreshes user data from database,
   * and finally checks if user has admin role
   *
   * @param req - Express request object
   * @param res - Express response object
   * @param next - Express next middleware function
   */
  verifyAdmin = async (req: Request, res: Response, next: NextFunction) => {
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
          // Refresh user data from database to ensure current state
          const freshUser = await this.userRepository.findOne({
            where: { id: decodedUser.id },
            select: ['id', 'email', 'name', 'role', 'createdAt', 'updatedAt'],
          });

          if (!freshUser) {
            return res.status(401).json({
              success: false,
              message: 'User not found',
            });
          }

          // Check if user has admin role
          if (freshUser.role !== 'admin') {
            return res.status(403).json({
              success: false,
              message: 'Access denied. Admin privileges required.',
            });
          }

          // Attach fresh user data to request object
          (req as any).user = {
            id: freshUser.id,
            email: freshUser.email,
            name: freshUser.name,
            role: freshUser.role,
          };

          // User is admin with fresh data, proceed to next middleware
          next();
        } catch (dbError) {
          console.error('Database error in admin middleware:', dbError);
          return res.status(500).json({
            success: false,
            message: 'Internal server error',
          });
        }
      });
    } catch (error) {
      console.error('Admin middleware error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
    }
  };
}