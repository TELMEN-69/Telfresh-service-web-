import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AuthService } from '../services/AuthService';

/**
 * Authentication Controller
 * Handles HTTP requests for user registration and login
 */
export class AuthController {
  private authService = new AuthService();

  /**
   * Register endpoint - Create new user account
   * POST /api/auth/register
   * Body: { email, name, password, role? }
   *
   * @param req - Express request object
   * @param res - Express response object
   */
  async register(req: Request, res: Response) {
    try {
      // Extract email, name, password, and optional role from request body
      const { email, name, password, role } = req.body;

      // Validate input
      if (!email || !name || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email, name, and password are required',
        });
      }

      // Validate role if provided
      const validRoles = ['user', 'businessman', 'admin'];
      if (role && !validRoles.includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role. Must be one of: user, businessman, admin',
        });
      }

      // Call auth service to register user
      const result = await this.authService.register(email, name, password, role || 'user');

      // Return success response with user data and token
      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          user: result.user,
          token: result.token,
        },
      });
    } catch (error: any) {
      // Return error response
      return res.status(400).json({
        success: false,
        message: error.message || 'Registration failed',
      });
    }
  }

  /**
   * Login endpoint - Authenticate user and generate JWT token
   * POST /api/auth/login
   * Body: { email, password }
   *
   * @param req - Express request object
   * @param res - Express response object
   */
  async login(req: Request, res: Response) {
    try {
      // Extract email and password from request body
      const { email, password } = req.body;

      // Validate input
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required',
        });
      }

      // Call auth service to login user
      const result = await this.authService.login(email, password);

      // Return success response with user data and JWT token
      return res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          user: result.user,
          token: result.token,
        },
      });
    } catch (error: any) {
      // Return error response (401 Unauthorized)
      return res.status(401).json({
        success: false,
        message: error.message || 'Login failed',
      });
    }
  }

  async logout(_req: Request, res: Response) {
    return res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  }

  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;

      if (!email || typeof email !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Email is required',
        });
      }

      const result = await this.authService.createPasswordResetToken(email.trim());

      return res.status(200).json({
        success: true,
        message: 'Хэрэв бүртгэлтэй имэйл бол сэргээх токен үүсгэлээ.',
        data: {
          resetToken: result.found ? result.resetToken : null,
          expiresInMinutes: result.found ? result.expiresInMinutes : null,
        },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to process forgot password request',
      });
    }
  }

  async resetPassword(req: Request, res: Response) {
    try {
      const { resetToken, newPassword, confirmPassword } = req.body;

      if (!resetToken || typeof resetToken !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Reset token is required',
        });
      }

      if (!newPassword || typeof newPassword !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'New password is required',
        });
      }

      if (!confirmPassword || typeof confirmPassword !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Password confirmation is required',
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Passwords do not match',
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters long',
        });
      }

      const result = await this.authService.resetPassword(resetToken.trim(), newPassword);

      return res.status(200).json({
        success: true,
        message: 'Нууц үг амжилттай шинэчлэгдлээ.',
        data: {
          user: result.user,
        },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to reset password',
      });
    }
  }

  async googleAuth(_req: Request, res: Response) {
    return res.status(501).json({
      success: false,
      message: 'Google бүртгэл дараагийн хувилбарт нэмэгдэнэ.',
    });
  }

  async googleCallback(_req: Request, res: Response) {
    return res.status(501).json({
      success: false,
      message: 'Google бүртгэл дараагийн хувилбарт нэмэгдэнэ.',
    });
  }

  async verifyRole(req: Request, res: Response) {
    try {
      // User should already be attached by AuthMiddleware
      const user = (req as any).user;

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Get required role from query params (optional)
      const requiredRole = req.query.requiredRole as string;

      // If specific role is required, check if user has it
      if (requiredRole) {
        const validRoles = ['user', 'businessman', 'admin'];
        if (!validRoles.includes(requiredRole)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid required role',
          });
        }

        const hasRequiredRole = user.role === requiredRole;
        return res.status(200).json({
          success: true,
          message: 'Role verification completed',
          data: {
            hasRole: hasRequiredRole,
            userRole: user.role,
            requiredRole,
          },
        });
      }

      // Return user's current role information
      return res.status(200).json({
        success: true,
        message: 'User role verified',
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
        },
      });
    } catch (error: any) {
      console.error('Role verification error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Role verification failed',
      });
    }
  }

  /**
   * Refresh user session endpoint - Get fresh user data from database
   * GET /api/auth/refresh-session
   * Headers: Authorization: Bearer <token>
   *
   * @param req - Express request object
   * @param res - Express response object
   */
  async refreshSession(req: Request, res: Response) {
    try {
      // User should already be attached by AuthMiddleware
      const tokenUser = (req as any).user;

      if (!tokenUser || !tokenUser.id) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token',
        });
      }

      // Fetch fresh user data from database
      const freshUser = await this.authService.getUserById(tokenUser.id);

      if (!freshUser) {
        return res.status(401).json({
          success: false,
          message: 'User not found',
        });
      }

      const secret = process.env.JWT_SECRET || 'default-secret';
      const expiresIn = process.env.JWT_EXPIRE || '7d';
      const token = jwt.sign(
        { id: freshUser.id, email: freshUser.email, role: freshUser.role } as any,
        secret as any,
        { expiresIn } as any
      );

      return res.status(200).json({
        success: true,
        message: 'Session refreshed',
        data: {
          user: freshUser,
          token,
        },
      });
    } catch (error: any) {
      console.error('Session refresh error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Session refresh failed',
      });
    }
  }
}
