import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { v4 as uuidv4 } from 'uuid';
import { AdminRequestStatus, AdminRequestType } from '../entities/AdminRequest';
import { User } from '../entities/User';
import { isGmailAddress } from '../utils/emailValidation';

type AdminRequestUser = Pick<User, 'id' | 'email' | 'name' | 'role' | 'createdAt' | 'updatedAt'>;

type AdminRequestResponseShape = {
  id: string;
  userId: string;
  type: AdminRequestType;
  message: string;
  status: AdminRequestStatus;
  adminReply?: string | null;
  createdAt: Date;
  user?: AdminRequestUser;
};

export class AdminRequestController {
  /**
   * Submit a request
   * POST /api/admin-requests
   * Auth required
   * Body: { type: 'become_businessman' | 'report_service' | 'other', message: string }
   */
  async submitRequest(req: Request, res: Response) {
    try {
      const decodedUser = (req as any).user as { id?: string } | undefined;
      const userId = decodedUser?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const { type, message } = req.body as {
        type?: AdminRequestType;
        message?: string;
      };

      if (!type) {
        return res.status(400).json({
          success: false,
          message: 'Request type is required',
        });
      }

      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Message is required',
        });
      }

      // Enforce Gmail requirement for users requesting to become businessman
      if (type === 'become_businessman') {
        const userRepo = AppDataSource.getRepository(User);
        const userRow = await userRepo.findOne({
          where: { id: userId },
          select: ['id', 'email'],
        });

        if (!userRow?.email || !isGmailAddress(userRow.email)) {
          return res.status(403).json({
            success: false,
            message: 'Бизнесийн данс (Gmail) хаяг шаардлагатай.',
          });
        }
      }

      const requestId = uuidv4();

      await AppDataSource.query(
        `
        INSERT INTO admin_requests ("id", "userId", "type", "message", "status", "createdAt", "adminReply")
        VALUES ($1, $2, $3, $4, $5, NOW(), NULL)
        `,
        [requestId, userId, type, message.trim(), 'pending' as AdminRequestStatus]
      );

      const [row] = await AppDataSource.query(
        `
        SELECT
          ar."id" AS "id",
          ar."userId" AS "userId",
          ar."type" AS "type",
          ar."message" AS "message",
          ar."status" AS "status",
          ar."adminReply" AS "adminReply",
          ar."createdAt" AS "createdAt",
          u."id" AS "user_id",
          u."email" AS "user_email",
          u."name" AS "user_name",
          u."role" AS "user_role",
          u."createdAt" AS "user_createdAt",
          u."updatedAt" AS "user_updatedAt"
        FROM admin_requests ar
        LEFT JOIN users u ON u."id" = ar."userId"
        WHERE ar."id" = $1
        `,
        [requestId]
      );

      const saved: AdminRequestResponseShape = {
        id: row.id,
        userId: row.userId,
        type: row.type,
        message: row.message,
        status: row.status,
        adminReply: row.adminReply,
        createdAt: new Date(row.createdAt),
        user: row.user_id
          ? {
              id: row.user_id,
              email: row.user_email,
              name: row.user_name,
              role: row.user_role,
              createdAt: row.user_createdAt ? new Date(row.user_createdAt) : undefined,
              updatedAt: row.user_updatedAt ? new Date(row.user_updatedAt) : undefined,
            }
          : undefined,
      };

      return res.status(201).json({
        success: true,
        message: 'Admin request submitted successfully',
        data: { request: saved },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to submit request',
      });
    }
  }

  /**
   * Get all requests
   * GET /api/admin/requests
   * Admin middleware required
   */
  async getRequests(req: Request, res: Response) {
    try {
      const rows = await AppDataSource.query(
        `
        SELECT
          ar."id" AS "id",
          ar."userId" AS "userId",
          ar."type" AS "type",
          ar."message" AS "message",
          ar."status" AS "status",
          ar."adminReply" AS "adminReply",
          ar."createdAt" AS "createdAt",
          u."id" AS "user_id",
          u."email" AS "user_email",
          u."name" AS "user_name",
          u."role" AS "user_role",
          u."createdAt" AS "user_createdAt",
          u."updatedAt" AS "user_updatedAt"
        FROM admin_requests ar
        LEFT JOIN users u ON u."id" = ar."userId"
        ORDER BY ar."createdAt" DESC
        `
      );

      const requests: AdminRequestResponseShape[] = rows.map((row: any) => ({
        id: row.id,
        userId: row.userId,
        type: row.type,
        message: row.message,
        status: row.status,
        adminReply: row.adminReply,
        createdAt: new Date(row.createdAt),
        user: row.user_id
          ? {
              id: row.user_id,
              email: row.user_email,
              name: row.user_name,
              role: row.user_role,
              createdAt: row.user_createdAt ? new Date(row.user_createdAt) : undefined,
              updatedAt: row.user_updatedAt ? new Date(row.user_updatedAt) : undefined,
            }
          : undefined,
      }));

      return res.status(200).json({
        success: true,
        message: `Found ${requests.length} admin requests`,
        data: { requests },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch requests',
      });
    }
  }

  /**
   * Update request status
   * PUT /api/admin/requests/:id
   * Admin middleware required
   * Body: { status: 'approved' | 'rejected', adminReply?: string }
   */
  async updateRequest(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Request id is required',
        });
      }

      const { status, adminReply } = req.body as { status?: AdminRequestStatus; adminReply?: string };

      if (adminReply !== undefined && (typeof adminReply !== 'string' || adminReply.trim().length === 0)) {
        return res.status(400).json({
          success: false,
          message: 'Admin reply must be a non-empty string when provided',
        });
      }

      if (!status || !['approved', 'rejected'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be approved or rejected',
        });
      }

      const [existing] = await AppDataSource.query(
        `
        SELECT
          ar."id" AS "id",
          ar."userId" AS "userId",
          ar."type" AS "type"
        FROM admin_requests ar
        WHERE ar."id" = $1
        `,
        [id]
      );

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Request not found',
        });
      }

      await AppDataSource.query(
        `
        UPDATE admin_requests
        SET "status" = $1,
            "adminReply" = $2
        WHERE "id" = $3
        `,
        [status, adminReply !== undefined ? adminReply.trim() : null, id]
      );

      // If become_businessman approved -> update user role (must enforce Gmail rule)
      if (status === 'approved' && existing.type === 'become_businessman') {
        const [userRow] = await AppDataSource.query(
          `
          SELECT "email"
          FROM users
          WHERE "id" = $1
          `,
          [existing.userId]
        );

        const email = userRow?.email as string | undefined;

        if (!email || !isGmailAddress(email)) {
          return res.status(403).json({
            success: false,
            message: 'Бизнесийн данс (businessman) үүсгэхэд Gmail хаяг шаардлагатай.',
          });
        }

        await AppDataSource.query(
          `
          UPDATE users
          SET "role" = 'businessman'
          WHERE "id" = $1
          `,
          [existing.userId]
        );
      }

      const [row] = await AppDataSource.query(
        `
        SELECT
          ar."id" AS "id",
          ar."userId" AS "userId",
          ar."type" AS "type",
          ar."message" AS "message",
          ar."status" AS "status",
          ar."adminReply" AS "adminReply",
          ar."createdAt" AS "createdAt",
          u."id" AS "user_id",
          u."email" AS "user_email",
          u."name" AS "user_name",
          u."role" AS "user_role",
          u."createdAt" AS "user_createdAt",
          u."updatedAt" AS "user_updatedAt"
        FROM admin_requests ar
        LEFT JOIN users u ON u."id" = ar."userId"
        WHERE ar."id" = $1
        `,
        [id]
      );

      const saved: AdminRequestResponseShape = {
        id: row.id,
        userId: row.userId,
        type: row.type,
        message: row.message,
        status: row.status,
        adminReply: row.adminReply,
        createdAt: new Date(row.createdAt),
        user: row.user_id
          ? {
              id: row.user_id,
              email: row.user_email,
              name: row.user_name,
              role: row.user_role,
              createdAt: row.user_createdAt ? new Date(row.user_createdAt) : undefined,
              updatedAt: row.user_updatedAt ? new Date(row.user_updatedAt) : undefined,
            }
          : undefined,
      };

      return res.status(200).json({
        success: true,
        message: 'Request updated successfully',
        data: { request: saved },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update request',
      });
    }
  }

  /**
   * Get current user admin requests
   * GET /api/me/admin-requests
   * Auth required
   */
  async getMyRequests(req: Request, res: Response) {
    try {
      const decodedUser = (req as any).user as { id?: string } | undefined;
      const userId = decodedUser?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const rows = await AppDataSource.query(
        `
        SELECT
          ar."id" AS "id",
          ar."userId" AS "userId",
          ar."type" AS "type",
          ar."message" AS "message",
          ar."status" AS "status",
          ar."adminReply" AS "adminReply",
          ar."createdAt" AS "createdAt"
        FROM admin_requests ar
        WHERE ar."userId" = $1
        ORDER BY ar."createdAt" DESC
        `,
        [userId]
      );

      const requests: AdminRequestResponseShape[] = rows.map((row: any) => ({
        id: row.id,
        userId: row.userId,
        type: row.type,
        message: row.message,
        status: row.status,
        adminReply: row.adminReply,
        createdAt: new Date(row.createdAt),
      }));

      return res.status(200).json({
        success: true,
        message: `Found ${requests.length} admin requests`,
        data: { requests },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch requests',
      });
    }
  }
}
