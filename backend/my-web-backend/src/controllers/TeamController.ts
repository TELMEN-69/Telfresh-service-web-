import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { Business } from '../entities/Business';
import { TeamMember } from '../entities/TeamMember';
import { TeamService, TeamMemberCreatePayload, TeamMemberUpdatePayload } from '../services/TeamService';

export class TeamController {
  private teamService = new TeamService();

  private getBusinessRepository() {
    return AppDataSource.getRepository(Business);
  }

  private getTeamRepository() {
    return AppDataSource.getRepository(TeamMember);
  }

  private async assertBusinessOwnership(businessId: string, userId: string) {
    const businessRepository = this.getBusinessRepository();
    const business = await businessRepository.findOne({
      where: { id: businessId, ownerId: userId },
      select: ['id'],
    });

    if (!business) {
      const err = new Error('Access denied. You do not own this business.');
      (err as any).statusCode = 403;
      throw err;
    }
  }

  /**
   * GET /api/team/:businessId
   * GET /api/team/my-business?businessId=...
   */
  async getTeamMembers(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id as string | undefined;
      const queryBusinessId =
        typeof req.query.businessId === 'string' && req.query.businessId.trim().length > 0
          ? req.query.businessId.trim()
          : '';
      const paramBusinessId =
        typeof req.params.businessId === 'string' && req.params.businessId.trim().length > 0
          ? req.params.businessId.trim()
          : '';
      const businessId = queryBusinessId || paramBusinessId;

      if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
      if (!businessId) return res.status(400).json({ success: false, message: 'businessId is required' });

      await this.assertBusinessOwnership(businessId, userId);

      const team = await this.teamService.getTeamMembers(businessId);

      return res.status(200).json({
        success: true,
        message: `Found ${team.length} team members`,
        data: { team },
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 500;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to fetch team members',
      });
    }
  }

  /**
   * POST /api/team
   */
  async createTeamMember(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id as string | undefined;
      const body = req.body as Partial<TeamMemberCreatePayload> & { businessId?: string };

      if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
      if (!body?.businessId) return res.status(400).json({ success: false, message: 'businessId is required' });
      if (!body.name || typeof body.name !== 'string') {
        return res.status(400).json({ success: false, message: 'name is required' });
      }
      if (!body.email || typeof body.email !== 'string') {
        return res.status(400).json({ success: false, message: 'email is required' });
      }

      await this.assertBusinessOwnership(body.businessId, userId);

      const created = await this.teamService.createTeamMember({
        businessId: body.businessId,
        name: body.name,
        email: body.email,
        phone: body.phone ?? null,
        role: body.role,
        permissionRole: body.permissionRole,
        avatar: body.avatar ?? null,
      });

      return res.status(201).json({
        success: true,
        message: 'Team member created successfully',
        data: { teamMember: created },
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to create team member',
      });
    }
  }

  /**
   * PUT /api/team/:id
   */
  async updateTeamMember(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id as string | undefined;
      const id = req.params.id;

      if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
      if (!id) return res.status(400).json({ success: false, message: 'id is required' });

      const teamRepository = this.getTeamRepository();
      const existing = await teamRepository.findOne({
        where: { id },
        select: ['id', 'businessId'],
      });

      if (!existing) return res.status(404).json({ success: false, message: 'Team member not found' });

      await this.assertBusinessOwnership(existing.businessId, userId);

      const body = req.body as TeamMemberUpdatePayload;
      const updated = await this.teamService.updateTeamMember(id, body);

      return res.status(200).json({
        success: true,
        message: 'Team member updated successfully',
        data: { teamMember: updated },
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to update team member',
      });
    }
  }

  /**
   * DELETE /api/team/:id
   */
  async deleteTeamMember(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id as string | undefined;
      const id = req.params.id;

      if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
      if (!id) return res.status(400).json({ success: false, message: 'id is required' });

      const teamRepository = this.getTeamRepository();
      const existing = await teamRepository.findOne({
        where: { id },
        select: ['id', 'businessId'],
      });

      if (!existing) return res.status(404).json({ success: false, message: 'Team member not found' });

      await this.assertBusinessOwnership(existing.businessId, userId);

      await this.teamService.deleteTeamMember(id);

      return res.status(200).json({
        success: true,
        message: 'Team member deleted successfully',
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to delete team member',
      });
    }
  }
}
