import { AppDataSource } from '../../data-source';
import { Booking } from '../entities/Booking';
import { Service } from '../entities/Service';
import { SelectQueryBuilder } from 'typeorm';

export type BusinessSegmentsCounts = {
  newClients: number;
  recentClients: number;
  firstVisit: number;
  loyalClients: number;
  lapsedClients: number;
};

type SegmentDateRange = {
  since30: Date;
  since90: Date;
  since5Months: Date;
  next30: Date;
  now: Date;
};

const addDays = (date: Date, days: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const subtractDays = (date: Date, days: number): Date => addDays(date, -days);

const subtractMonths = (date: Date, months: number): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() - months);
  return d;
};

export class BusinessSegmentsService {
  private bookingRepository = AppDataSource.getRepository(Booking);

  private buildRanges(now: Date): SegmentDateRange {
    const since30 = subtractDays(now, 30);
    const since90 = subtractDays(now, 90);
    const since5Months = subtractMonths(now, 5);
    const next30 = addDays(now, 30);

    return { since30, since90, since5Months, next30, now };
  }

  async getBusinessSegmentsCounts(businessId: string, now: Date = new Date()): Promise<BusinessSegmentsCounts> {
    const ranges = this.buildRanges(now);

    // Common base query for business-owned services.
    // We join bookings -> services to filter by business scope.
    const baseJoin = (
      qb: SelectQueryBuilder<Booking>
    ): SelectQueryBuilder<Booking> => {
      return qb
        .innerJoin(Service, 'service', 'service.id = booking.serviceId')
        .where('service.isApproved = :approved', { approved: true })
        .andWhere('(service.businessId = :businessId OR service.locationId = :businessId)', { businessId });
    };

    // 1) Compute earliest bookingDate per client for this business (confirmed+completed).
    //    Used for newClients and firstVisit.
    const minDateRows = await baseJoin(
      this.bookingRepository.createQueryBuilder('booking')
    )
      .select('booking.userId', 'userId')
      .addSelect('MIN(booking.bookingDate)', 'minDate')
      .andWhere("booking.status IN ('confirmed','completed')")
      .groupBy('booking.userId')
      .getRawMany<{ userId: string; minDate: string }>();

    const minDates = new Map<string, Date>();
    for (const row of minDateRows) {
      const parsed = new Date(row.minDate);
      if (!Number.isNaN(parsed.getTime())) minDates.set(row.userId, parsed);
    }

    // 2) recentClients: unique clients with at least one booking in last 30 days (<= now)
    const recentUserRows = await baseJoin(
      this.bookingRepository.createQueryBuilder('booking')
    )
      .select('DISTINCT booking.userId', 'userId')
      .andWhere("booking.status IN ('confirmed','completed')")
      .andWhere('booking.bookingDate >= :since30', { since30: ranges.since30 })
      .andWhere('booking.bookingDate <= :now', { now: ranges.now })
      .getRawMany<{ userId: string }>();

    const recentUserIds = new Set(recentUserRows.map((r) => r.userId));

    // 3) firstVisit: clients whose earliest booking is in the future (minDate > now),
    //    and who have at least one booking in next 30 days.
    const next30UserRows = await baseJoin(
      this.bookingRepository.createQueryBuilder('booking')
    )
      .select('DISTINCT booking.userId', 'userId')
      .andWhere("booking.status IN ('confirmed','completed')")
      .andWhere('booking.bookingDate >= :now', { now: ranges.now })
      .andWhere('booking.bookingDate <= :next30', { next30: ranges.next30 })
      .getRawMany<{ userId: string }>();

    const next30UserIds = new Set(next30UserRows.map((r) => r.userId));

    // Derive newClients & firstVisit from minDates + recent/next sets.
    let newClients = 0;
    let firstVisit = 0;

    for (const [userId, minDate] of minDates.entries()) {
      if (minDate > ranges.since30 && minDate <= ranges.now) {
        // first time client within last 30 days
        newClients += 1;
      }

      if (minDate > ranges.now && next30UserIds.has(userId)) {
        // no past purchases, has a future booking
        firstVisit += 1;
      }
    }

    // 4) loyalClients: in last 5 months, clients with 2+ completed bookings.
    const loyalRows = await baseJoin(
      this.bookingRepository.createQueryBuilder('booking')
    )
      .select('booking.userId', 'userId')
      .addSelect('COUNT(booking.id)', 'completedCount')
      .andWhere("booking.status = 'completed'")
      .andWhere('booking.bookingDate >= :since5Months', { since5Months: ranges.since5Months })
      .andWhere('booking.bookingDate <= :now', { now: ranges.now })
      .groupBy('booking.userId')
      .getRawMany<{ userId: string; completedCount: string }>();

    let loyalClients = 0;
    for (const row of loyalRows) {
      const n = parseInt(row.completedCount, 10);
      if (!Number.isNaN(n) && n >= 2) loyalClients += 1;
    }

    // 5) lapsedClients: last completed booking date <= now-90 days.
    //    Need MAX over all completed bookings for this business.
    const lastCompletedRows = await baseJoin(
      this.bookingRepository.createQueryBuilder('booking')
    )
      .select('booking.userId', 'userId')
      .addSelect('MAX(booking.bookingDate)', 'lastCompletedDate')
      .andWhere("booking.status = 'completed'")
      .groupBy('booking.userId')
      .getRawMany<{ userId: string; lastCompletedDate: string }>();

    const lapsedCutoff = ranges.since90; // now - 90 days
    let lapsedClients = 0;

    for (const row of lastCompletedRows) {
      const parsed = new Date(row.lastCompletedDate);
      if (Number.isNaN(parsed.getTime())) continue;
      if (parsed <= lapsedCutoff) lapsedClients += 1;
    }

    const recentClients = recentUserIds.size;

    return {
      newClients,
      recentClients,
      firstVisit,
      loyalClients,
      lapsedClients,
    };
  }
}
