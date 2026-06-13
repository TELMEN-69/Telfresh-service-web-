import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';

/**
 * Authentication Middleware
 * Verifies JWT token from request headers and attaches user info to request
 * Should be applied to protected routes
 */
export class AuthMiddleware {
  private authService = new AuthService();

  /**
   * Middleware function to verify JWT token
   * Expects token in Authorization header: "Bearer <token>"
   * Extracts user info from token and attaches to request object
   *
   * @param req - Express request object
   * @param res - Express response object
   * @param next - Express next middleware function
   */
  verifyToken = (req: Request, res: Response, next: NextFunction) => {
    try {
      // Get Authorization header
      const authHeader = req.headers.authorization;

      // Check if Authorization header exists
      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: 'Authorization header missing',
        });
      }

      // Extract token from "Bearer <token>" format
      const parts = authHeader.split(' ');
      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return res.status(401).json({
          success: false,
          message: 'Invalid authorization header format. Expected: Bearer <token>',
        });
      }

      const token = parts[1];

      // Verify the token using auth service
      const decoded = this.authService.verifyToken(token);

      // Attach user info to request object for use in route handlers
      (req as any).user = decoded;

      // Continue to next middleware/route handler
      next();
    } catch (error: any) {
      // Return 401 Unauthorized if token is invalid or expired
      return res.status(401).json({
        success: false,
        message: error.message || 'Invalid or expired token',
      });
    }
  };

  /**
   * Optional auth middleware:
   * - If Authorization header is missing, continue without req.user (cold-start).
   * - If token exists but is invalid/expired, continue without req.user.
   * - If token is valid, attaches req.user.
   *
   * Useful for endpoints like /api/recommendations where anonymous users are allowed.
   */
  verifyTokenOptional = (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    // Anonymous request: no user attached
    if (!authHeader) return next();

    // If header format is not Bearer, ignore token and continue
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return next();

    const token = parts[1];

    try {
      const decoded = this.authService.verifyToken(token);
      (req as any).user = decoded;
    } catch {
      // Ignore invalid token for optional auth
    }

    return next();
  };
}
