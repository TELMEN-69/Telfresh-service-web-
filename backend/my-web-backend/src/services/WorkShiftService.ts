import { AppDataSource } from '../../data-source';
import { WorkShift, DayOfWeek, WorkShiftStatus } from '../entities/WorkShift';
import { TeamMember } from '../entities/TeamMember';
import { Business } from '../entities/Business';
import { Service } from '../entities/Service';

export type WorkShiftCreatePayload = {
  businessId: string;
  title: string;
  teamMemberId?: string | null;
  serviceId?: string | null;
  date: string | Date;
  startTime: string;
  endTime: string;
  note?: string | null;
  status?: WorkShiftStatus;
};

export type WorkShiftUpdatePayload = Partial<
  Pick<
    WorkShift,
    'title' | 'startTime' | 'endTime' | 'teamMemberId' | 'serviceId' | 'date' | 'note' | 'status'
  >
>;

function parseTimeToMinutes(value: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) throw new Error('Invalid time format. Expected HH:mm');

  const hh = Number(match[1]);
  const mm = Number(match[2]);

  if (!Number.isFinite(hh) || !Number.isFinite(mm)) throw new Error('Invalid time format. Expected HH:mm');
  if (hh < 0 || hh > 23) throw new Error('Invalid hour');
  if (mm < 0 || mm > 59) throw new Error('Invalid minute');

  return hh * 60 + mm;
}

function computeTotalHours(startTime: string, endTime: string): number {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (endMinutes <= startMinutes) {
    throw new Error('endTime must be after startTime');
  }

  const diffMinutes = endMinutes - startMinutes;
  return Math.round((diffMinutes / 60) * 100) / 100;
}

function toDateOnly(value: string | Date): Date {
  const next = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(next.getTime())) {
    throw new Error('Date is invalid');
  }

  next.setHours(0, 0, 0, 0);
  return next;
}

function normalizeStatus(value?: WorkShiftStatus): WorkShiftStatus {
  return value === 'inactive' ? 'inactive' : 'active';
}

function normalizeText(value?: string | null): string | null {
  if (typeof value !== 'string') return value ?? null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toDayOfWeek(date: Date): DayOfWeek {
  const map: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[date.getDay()] ?? 'Mon';
}

export class WorkShiftService {
  private getShiftRepository() {
    return AppDataSource.getRepository(WorkShift);
  }

  private getTeamMemberRepository() {
    return AppDataSource.getRepository(TeamMember);
  }

  private getBusinessRepository() {
    return AppDataSource.getRepository(Business);
  }

  private getServiceRepository() {
    return AppDataSource.getRepository(Service);
  }

  async getShiftsForBusiness(businessId: string): Promise<WorkShift[]> {
    return this.getShiftRepository().find({
      where: { businessId },
      relations: ['teamMember'],
      order: { date: 'DESC', createdAt: 'DESC' },
    });
  }

  async getShiftsForWeek(businessId: string, weekStartDate: Date): Promise<WorkShift[]> {
    const weekStart = toDateOnly(weekStartDate);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    return this.getShiftRepository().find({
      where: { businessId },
      relations: ['teamMember'],
      order: { date: 'ASC', createdAt: 'ASC' },
    }).then((shifts) =>
      shifts.filter((shift) => {
        const shiftDate = toDateOnly(shift.date);
        return shiftDate >= weekStart && shiftDate <= weekEnd;
      })
    );
  }

  async createShift(payload: WorkShiftCreatePayload): Promise<WorkShift> {
    const repo = this.getShiftRepository();
    const date = toDateOnly(payload.date);
    const startTime = String(payload.startTime).trim();
    const endTime = String(payload.endTime).trim();

    if (!payload.title || !payload.title.trim()) {
      throw new Error('title is required');
    }

    if (payload.teamMemberId) {
      const member = await this.getTeamMemberRepository().findOne({
        where: { id: payload.teamMemberId, businessId: payload.businessId },
        select: ['id'],
      });

      if (!member) {
        throw new Error('Team member not found for this business');
      }
    }

    if (payload.serviceId) {
      const service = await this.getServiceRepository().findOne({
        where: { id: payload.serviceId },
        select: ['id', 'businessId', 'locationId'],
      });

      if (!service) {
        throw new Error('Service not found');
      }

      const business = await this.getBusinessRepository().findOne({
        where: { id: payload.businessId },
        select: ['id', 'locationId'],
      });

      if (!business || (service.businessId !== payload.businessId && service.locationId !== business.locationId)) {
        throw new Error('Service does not belong to this business');
      }
    }

    const duplicate = await repo.findOne({
      where: {
        businessId: payload.businessId,
        date,
        teamMemberId: payload.teamMemberId ?? null,
        serviceId: payload.serviceId ?? null,
      },
      select: ['id'],
    });

    if (duplicate) {
      const error = new Error('A shift already exists for this date and assignment.');
      (error as any).statusCode = 409;
      throw error;
    }

    const totalHours = computeTotalHours(startTime, endTime);

    const shift = repo.create({
      businessId: payload.businessId,
      title: payload.title.trim(),
      teamMemberId: payload.teamMemberId ?? null,
      serviceId: payload.serviceId ?? null,
      date,
      dayOfWeek: toDayOfWeek(date),
      weekStartDate: date,
      startTime,
      endTime,
      note: normalizeText(payload.note),
      status: normalizeStatus(payload.status),
      totalHours,
    });

    return repo.save(shift);
  }

  async upsertShift(payload: {
    businessId: string;
    teamMemberId: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    weekStartDate: Date;
  }): Promise<WorkShift> {
    const existing = await this.getShiftRepository().findOne({
      where: {
        businessId: payload.businessId,
        teamMemberId: payload.teamMemberId,
        weekStartDate: toDateOnly(payload.weekStartDate),
        dayOfWeek: payload.dayOfWeek,
      },
    });

    if (existing) {
      existing.startTime = payload.startTime;
      existing.endTime = payload.endTime;
      existing.totalHours = computeTotalHours(payload.startTime, payload.endTime);
      return this.getShiftRepository().save(existing);
    }

    const member = await this.getTeamMemberRepository().findOne({
      where: { id: payload.teamMemberId, businessId: payload.businessId },
      select: ['id'],
    });

    if (!member) throw new Error('Team member not found for this business');

    const shift = this.getShiftRepository().create({
      businessId: payload.businessId,
      teamMemberId: payload.teamMemberId,
      dayOfWeek: payload.dayOfWeek,
      startTime: payload.startTime,
      endTime: payload.endTime,
      weekStartDate: toDateOnly(payload.weekStartDate),
      date: toDateOnly(payload.weekStartDate),
      totalHours: computeTotalHours(payload.startTime, payload.endTime),
      title: `${payload.dayOfWeek} shift`,
      status: 'active',
      note: null,
      serviceId: null,
    });

    return this.getShiftRepository().save(shift);
  }

  async updateShift(id: string, payload: WorkShiftUpdatePayload): Promise<WorkShift> {
    const repo = this.getShiftRepository();
    const existing = await repo.findOne({ where: { id }, relations: ['teamMember'] });
    if (!existing) throw new Error('Shift not found');

    const nextTitle = payload.title !== undefined ? payload.title.trim() : existing.title ?? '';
    const nextDate = payload.date !== undefined ? toDateOnly(payload.date) : toDateOnly(existing.date);
    const nextStartTime = payload.startTime !== undefined ? String(payload.startTime).trim() : existing.startTime;
    const nextEndTime = payload.endTime !== undefined ? String(payload.endTime).trim() : existing.endTime;
    const nextTeamMemberId = payload.teamMemberId !== undefined ? payload.teamMemberId ?? null : existing.teamMemberId;
    const nextServiceId = payload.serviceId !== undefined ? payload.serviceId ?? null : existing.serviceId;

    if (!nextTitle) {
      throw new Error('title is required');
    }

    if (nextTeamMemberId) {
      const member = await this.getTeamMemberRepository().findOne({
        where: { id: nextTeamMemberId, businessId: existing.businessId },
        select: ['id'],
      });
      if (!member) throw new Error('Team member not found for this business');
    }

    if (nextServiceId) {
      const service = await this.getServiceRepository().findOne({
        where: { id: nextServiceId },
        select: ['id', 'businessId', 'locationId'],
      });

      if (!service) {
        throw new Error('Service not found');
      }

      const business = await this.getBusinessRepository().findOne({
        where: { id: existing.businessId },
        select: ['id', 'locationId'],
      });

      if (!business || (service.businessId !== existing.businessId && service.locationId !== business.locationId)) {
        throw new Error('Service does not belong to this business');
      }
    }

    const totalHours = computeTotalHours(nextStartTime, nextEndTime);

    existing.title = nextTitle;
    existing.date = nextDate;
    existing.dayOfWeek = toDayOfWeek(nextDate);
    existing.weekStartDate = nextDate;
    existing.startTime = nextStartTime;
    existing.endTime = nextEndTime;
    existing.teamMemberId = nextTeamMemberId;
    existing.serviceId = nextServiceId;
    existing.note = payload.note !== undefined ? normalizeText(payload.note) : existing.note;
    existing.status = payload.status !== undefined ? normalizeStatus(payload.status) : existing.status;
    existing.totalHours = totalHours;

    return repo.save(existing);
  }

  async deleteShift(id: string): Promise<void> {
    const existing = await this.getShiftRepository().findOne({ where: { id } });
    if (!existing) throw new Error('Shift not found');
    await this.getShiftRepository().remove(existing);
  }
}
