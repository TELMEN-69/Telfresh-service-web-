import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { Business } from '../entities/Business';
import { Service } from '../entities/Service';
import { WorkShift } from '../entities/WorkShift';
import { WorkShiftService, WorkShiftCreatePayload, WorkShiftUpdatePayload } from '../services/WorkShiftService';

type ActorRole = 'user' | 'businessman' | 'admin';

type WorkShiftResponse = {
  id: string;
  title: string;
  teamMemberId: string | null;
  teamMemberName: string | null;
  serviceId: string | null;
  serviceName: string | null;
  date: Date;
  dayOfWeek: string | null;
  weekStartDate: Date | null;
  startTime: string;
  endTime: string;
  note: string | null;
  status: 'active' | 'inactive';
  businessId: string;
  totalHours: number;
  createdAt: Date;
  updatedAt: Date;
};

function toDateOnly(value: string | Date): Date {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Date is invalid');
  }

  date.setHours(0, 0, 0, 0);
  return date;
}

export class WorkShiftController {
  private workShiftService = new WorkShiftService();

  private getBusinessRepository() {
    return AppDataSource.getRepository(Business);
  }

  private getServiceRepository() {
    return AppDataSource.getRepository(Service);
  }

  private getShiftRepository() {
    return AppDataSource.getRepository(WorkShift);
  }

  private getActor(req: Request): { id: string; role: ActorRole } | null {
    const actor = (req as any).user as { id?: string; role?: ActorRole } | undefined;
    if (!actor?.id || !actor.role) return null;
    return { id: String(actor.id), role: actor.role };
  }

  private requireBusinessActor(req: Request): { id: string; role: ActorRole } | null {
    const actor = this.getActor(req);
    if (!actor) return null;

    if (actor.role !== 'businessman' && actor.role !== 'admin') {
      return null;
    }

    return actor;
  }

  private async resolveBusinessId(req: Request, actor: { id: string; role: ActorRole }): Promise<string | null> {
    const explicit =
      typeof req.query.businessId === 'string' && req.query.businessId.trim().length > 0
        ? req.query.businessId.trim()
        : typeof req.params.businessId === 'string' && req.params.businessId.trim().length > 0
          ? req.params.businessId.trim()
          : null;

    if (explicit) return explicit;

    if (actor.role === 'admin') {
      return null;
    }

    const business = await this.getBusinessRepository().findOne({
      where: { ownerId: actor.id },
      select: ['id'],
      order: { createdAt: 'DESC' },
    });

    return business?.id ?? null;
  }

  private async assertBusinessOwnership(businessId: string, actor: { id: string; role: ActorRole }) {
    if (actor.role === 'admin') return;

    const business = await this.getBusinessRepository().findOne({
      where: { id: businessId, ownerId: actor.id },
      select: ['id'],
    });

    if (!business) {
      const err = new Error('Access denied. You do not own this business.');
      (err as any).statusCode = 403;
      throw err;
    }
  }

  private async buildShiftResponse(shift: WorkShift): Promise<WorkShiftResponse> {
    let serviceName: string | null = null;

    if (shift.serviceId) {
      const service = await this.getServiceRepository().findOne({
        where: { id: shift.serviceId },
        select: ['id', 'name'],
      });
      serviceName = service?.name ?? null;
    }

    return {
      id: shift.id,
      title: shift.title ?? '',
      teamMemberId: shift.teamMemberId ?? null,
      teamMemberName: shift.teamMember?.name ?? null,
      serviceId: shift.serviceId ?? null,
      serviceName,
      date: shift.date,
      dayOfWeek: shift.dayOfWeek ?? null,
      weekStartDate: shift.weekStartDate ?? null,
      startTime: shift.startTime,
      endTime: shift.endTime,
      note: shift.note ?? null,
      status: shift.status,
      businessId: shift.businessId,
      totalHours: shift.totalHours,
      createdAt: shift.createdAt,
      updatedAt: shift.updatedAt,
    };
  }

  /**
   * GET /api/shifts
   * GET /api/shifts/my-business
   * GET /api/shifts/:businessId
   */
  async getShiftsForBusiness(req: Request, res: Response) {
    try {
      const actor = this.requireBusinessActor(req);
      if (!actor) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Businessman privileges required.',
        });
      }

      const businessId = await this.resolveBusinessId(req, actor);
      if (!businessId) {
        return res.status(400).json({
          success: false,
          message: 'businessId is required',
        });
      }

      await this.assertBusinessOwnership(businessId, actor);

      const dateFilter =
        typeof req.query.date === 'string' && req.query.date.trim().length > 0
          ? toDateOnly(req.query.date)
          : null;

      const shifts = await this.workShiftService.getShiftsForBusiness(businessId);
      const filtered = dateFilter
        ? shifts.filter((shift) => new Date(shift.date).toISOString().slice(0, 10) === dateFilter.toISOString().slice(0, 10))
        : shifts;

      const response: WorkShiftResponse[] = [];
      for (const shift of filtered) {
        response.push(await this.buildShiftResponse(shift));
      }

      return res.status(200).json({
        success: true,
        message: `Found ${response.length} shifts`,
        data: { shifts: response },
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 500;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to fetch shifts',
      });
    }
  }

  /**
   * POST /api/shifts
   */
  async createShift(req: Request, res: Response) {
    try {
      const actor = this.requireBusinessActor(req);
      const body = req.body as Partial<WorkShiftCreatePayload>;

      if (!actor) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Businessman privileges required.',
        });
      }

      if (!body?.businessId) {
        return res.status(400).json({ success: false, message: 'businessId is required' });
      }

      if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
        return res.status(400).json({ success: false, message: 'title is required' });
      }

      if (body.date === undefined || body.date === null || body.date === '') {
        return res.status(400).json({ success: false, message: 'date is required' });
      }

      if (!body.startTime || typeof body.startTime !== 'string') {
        return res.status(400).json({ success: false, message: 'startTime is required' });
      }

      if (!body.endTime || typeof body.endTime !== 'string') {
        return res.status(400).json({ success: false, message: 'endTime is required' });
      }

      await this.assertBusinessOwnership(body.businessId, actor);

      const created = await this.workShiftService.createShift({
        businessId: body.businessId,
        title: body.title,
        teamMemberId: body.teamMemberId ?? null,
        serviceId: body.serviceId ?? null,
        date: body.date,
        startTime: body.startTime,
        endTime: body.endTime,
        note: body.note ?? null,
        status: body.status,
      });

      const response = await this.buildShiftResponse(created);

      return res.status(201).json({
        success: true,
        message: 'Shift saved successfully',
        data: { shift: response },
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to create shift',
      });
    }
  }

  /**
   * PUT /api/shifts/:id
   */
  async updateShift(req: Request, res: Response) {
    try {
      const actor = this.requireBusinessActor(req);
      const id = req.params.id;

      if (!actor) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Businessman privileges required.',
        });
      }

      if (!id) {
        return res.status(400).json({ success: false, message: 'id is required' });
      }

      const existing = await this.getShiftRepository().findOne({
        where: { id },
        relations: ['teamMember'],
      });

      if (!existing) {
        return res.status(404).json({ success: false, message: 'Shift not found' });
      }

      await this.assertBusinessOwnership(existing.businessId, actor);

      const body = req.body as Partial<WorkShiftUpdatePayload> & { businessId?: string };

      if (body.businessId && body.businessId !== existing.businessId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You do not own this business.',
        });
      }

      const updated = await this.workShiftService.updateShift(id, {
        title: body.title,
        teamMemberId: body.teamMemberId,
        serviceId: body.serviceId,
        date: body.date,
        startTime: body.startTime,
        endTime: body.endTime,
        note: body.note,
        status: body.status,
      });

      const response = await this.buildShiftResponse(updated);

      return res.status(200).json({
        success: true,
        message: 'Shift updated successfully',
        data: { shift: response },
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to update shift',
      });
    }
  }

  /**
   * DELETE /api/shifts/:id
   */
  async deleteShift(req: Request, res: Response) {
    try {
      const actor = this.requireBusinessActor(req);
      const id = req.params.id;

      if (!actor) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Businessman privileges required.',
        });
      }

      if (!id) {
        return res.status(400).json({ success: false, message: 'id is required' });
      }

      const existing = await this.getShiftRepository().findOne({
        where: { id },
        select: ['id', 'businessId'],
      });

      if (!existing) {
        return res.status(404).json({ success: false, message: 'Shift not found' });
      }

      await this.assertBusinessOwnership(existing.businessId, actor);

      await this.workShiftService.deleteShift(id);

      return res.status(200).json({
        success: true,
        message: 'Shift deleted successfully',
      });
    } catch (error: any) {
      const status = error?.statusCode ?? 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to delete shift',
      });
    }
  }
}
