import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';
import { Service } from '../entities/Service';
import { Booking } from '../entities/Booking';
import { Review } from '../entities/Review';
import { AdminRequest } from '../entities/AdminRequest';
import { isGmailAddress } from '../utils/emailValidation';
import { ServiceApprovalNotificationService } from '../services/ServiceApprovalNotificationService';

type UserRole = 'user' | 'businessman' | 'admin';

/**
 * Admin Controller
 * Handles administrative operations like user management, service approval, etc.
 */
export class AdminController {
  private get userRepository() {
    return AppDataSource.getRepository(User);
  }

  private get serviceRepository() {
    return AppDataSource.getRepository(Service);
  }

  private get bookingRepository() {
    return AppDataSource.getRepository(Booking);
  }

  private get reviewRepository() {
    return AppDataSource.getRepository(Review);
  }

  /**
   * Get all users
   * GET /api/admin/users
   */
  async getAllUsers(req: Request, res: Response) {
    try {
      const users = await this.userRepository.find({
        select: ['id', 'email', 'name', 'role', 'createdAt'],
        order: { createdAt: 'DESC' },
      });

      return res.status(200).json({
        success: true,
        message: `Found ${users.length} users`,
        data: { users },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch users',
      });
    }
  }

  /**
   * Change user role
   * PUT /api/admin/users/:id/role
   * Body: { role: 'user' | 'businessman' | 'admin' }
   */
  async changeUserRole(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'User ID is required',
        });
      }

      const { role } = req.body as { role?: UserRole };
      if (!role || !['user', 'businessman', 'admin'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role',
        });
      }

      const user = await this.userRepository.findOne({ where: { id } });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      // Enforce Gmail requirement when granting businessman role
      if (role === 'businessman') {
        if (!user.email || !isGmailAddress(user.email)) {
          return res.status(403).json({
            success: false,
            message: 'Бизнесийн данс үүсгэхийн тулд Gmail хаяг шаардлагатай.',
          });
        }
      }

      user.role = role;
      await this.userRepository.save(user);

      return res.status(200).json({
        success: true,
        message: 'User role updated successfully',
        data: { user },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update user role',
      });
    }
  }

  /**
   * Delete a user
   * DELETE /api/admin/users/:id
   */
  async deleteUser(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'User ID is required',
        });
      }

      const deleteResult = await this.userRepository.delete({ id });

      if (deleteResult.affected === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to delete user',
      });
    }
  }

  /**
   * Get all services
   * GET /api/admin/services
   */
  async getAllServices(req: Request, res: Response) {
    try {
      const services = await this.serviceRepository.find({
        relations: ['category', 'location'],
        order: { createdAt: 'DESC' },
      });

      return res.status(200).json({
        success: true,
        message: `Found ${services.length} services`,
        data: { services },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch services',
      });
    }
  }

  /**
   * Get pending services
   * GET /api/admin/services/pending
   * Returns services with isApproved=false + owner info
   *
   * NOTE: In this codebase, Service -> Location exists, but Location -> User ownership
   * does not exist. We return Location as "owner" for UI display.
   */
  async getPendingServices(req: Request, res: Response) {
    try {
      const services = await this.serviceRepository.find({
        where: { isApproved: false },
        relations: ['category', 'location'],
        order: { createdAt: 'DESC' },
      });

      const payload = services.map((service) => ({
        ...service,
        owner: service.location
          ? {
              id: service.location.id,
              name: service.location.name,
              address: service.location.address,
              city: service.location.city,
            }
          : null,
      }));

      return res.status(200).json({
        success: true,
        message: `Found ${payload.length} pending services`,
        data: { services: payload },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch pending services',
      });
    }
  }

  private getAdminId(req: Request): string | null {
    const decodedUser = (req as any).user as { id?: string } | undefined;
    return decodedUser?.id ?? null;
  }

  /**
   * Approve a service
   * PUT /api/admin/services/:id/approve
   */
  async approveService(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Service ID is required',
        });
      }

      const adminId = this.getAdminId(req);
      if (!adminId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const service = await this.serviceRepository.findOne({
        where: { id },
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: 'Service not found',
        });
      }

      service.isApproved = true;
      service.approvedAt = new Date();
      service.approvedBy = adminId;

      await this.serviceRepository.save(service);

      // Notify customers who follow the service's business
      await new ServiceApprovalNotificationService().createNotificationsForApprovedService(service.id);

      return res.status(200).json({
        success: true,
        message: 'Service approved successfully',
        data: { service },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to approve service',
      });
    }
  }

  /**
   * Reject a service (delete unapproved service)
   * DELETE /api/admin/services/:id/reject
   */
  async rejectService(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Service ID is required',
        });
      }

      const adminId = this.getAdminId(req);
      if (!adminId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const service = await this.serviceRepository.findOne({
        where: { id },
        relations: ['location'],
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: 'Service not found',
        });
      }

      if (service.isApproved) {
        return res.status(400).json({
          success: false,
          message: 'Cannot reject an already approved service',
        });
      }

      // "Notify owner" (console.log is enough per requirement)
      const ownerName = service.location?.name ?? service.locationId ?? 'Unknown owner';
      console.log(
        `[AdminRejectService] adminId=${adminId} rejected serviceId=${service.id} owner=${ownerName}`
      );

      await this.serviceRepository.delete({ id });

      return res.status(200).json({
        success: true,
        message: 'Service rejected and deleted successfully',
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to reject service',
      });
    }
  }

  /**
   * Get dashboard statistics
   * GET /api/admin/stats
   */
  async getDashboardStats(req: Request, res: Response) {
    try {
      const [userCount] = await this.userRepository.query('SELECT COUNT(*) as count FROM users');
      const bookingCountResult = await this.bookingRepository.query('SELECT COUNT(*) as count FROM bookings');
      const pendingServiceCount = await this.serviceRepository.count({ where: { isApproved: false } });

      const pendingRequestCountResult = await AppDataSource.query(
        'SELECT COUNT(*) as count FROM admin_requests WHERE status = $1',
        ['pending']
      );
      const pendingRequestCount = parseInt((pendingRequestCountResult?.[0]?.count ?? 0).toString());

      const totalBookings = parseInt((bookingCountResult?.[0]?.count ?? 0).toString());

      const stats = {
        totalUsers: parseInt(userCount.count),
        pendingServices: pendingServiceCount,
        pendingRequests: pendingRequestCount,
        totalBookings,
      };

      return res.status(200).json({
        success: true,
        message: 'Dashboard statistics retrieved successfully',
        data: stats,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch dashboard statistics',
      });
    }
  }
}
