import { AppDataSource, Business } from '../../data-source';
import { Between } from 'typeorm';
import { Booking } from '../entities/Booking';
import { User } from '../entities/User';
import { Service } from '../entities/Service';
import { UserActivity } from '../entities/UserActivity';
import { NotificationService } from './NotificationService';

type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

type AvailableSlotResponse = {
  serviceId: string;
  date: string;
  slotDurationMinutes: number;
  workingHours: { start: string; end: string } | null;
  slots: string[];
};

const WEEKDAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

const parseTimeToMinutes = (time: string): number | null => {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return hours * 60 + minutes;
};

const formatMinutesToTime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const addMinutes = (date: Date, minutes: number): Date => {
  return new Date(date.getTime() + minutes * 60_000);
};

const startOfDay = (date: Date): Date => {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
};

const isSameDay = (left: Date, right: Date): boolean => {
  return startOfDay(left).getTime() === startOfDay(right).getTime();
};

const normalizeDayKey = (value: string): string => {
  return value
    .trim()
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, '');
};

const getDayKeysForDate = (date: Date): string[] => {
  const weekday = WEEKDAY_NAMES[date.getDay()] ?? 'monday';
  const title = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const short = title.slice(0, 3);

  return [
    normalizeDayKey(weekday),
    normalizeDayKey(title),
    normalizeDayKey(short),
    normalizeDayKey(short.toUpperCase()),
  ];
};

const getServiceDurationMinutes = (service: Service): number => {
  const duration = Number(service.duration);
  if (!Number.isFinite(duration) || duration <= 0) return 60;
  return duration;
};

const getServiceWorkingHoursForDate = (
  service: Service,
  date: Date
): { start: string; end: string } | null => {
  const workingHours = service.workingHours;
  if (!workingHours) return null;

  if (typeof workingHours === 'string') {
    const match = workingHours.match(/(\d{1,2}:\d{2}).*?(\d{1,2}:\d{2})/);
    if (!match) return null;
    return { start: match[1], end: match[2] };
  }

  const entries = Object.entries(workingHours);
  if (entries.length === 0) return null;

  const keysForDate = getDayKeysForDate(date);
  const exactMatch = entries.find(([day]) => keysForDate.includes(normalizeDayKey(day)));
  if (exactMatch) {
    return { start: exactMatch[1].open, end: exactMatch[1].close };
  }

  if (entries.length === 1) {
    const [, hours] = entries[0]!;
    return { start: hours.open, end: hours.close };
  }

  return null;
};

const getBookingRange = (booking: Booking, serviceDurationMinutes: number): { start: Date; end: Date } => {
  const start = new Date(booking.bookingDate);
  const duration = getServiceDurationMinutes((booking as unknown as { service?: Service }).service ?? ({ duration: serviceDurationMinutes } as Service));
  return {
    start,
    end: addMinutes(start, duration),
  };
};

const bookingOverlaps = (
  existing: Booking,
  nextStart: Date,
  nextEnd: Date,
  serviceDurationMinutes: number
): boolean => {
  const current = getBookingRange(existing, serviceDurationMinutes);
  return current.start < nextEnd && nextStart < current.end;
};

/**
 * Booking Service
 * Handles service bookings/appointments
 */
export class BookingService {
  private bookingRepository = AppDataSource.getRepository(Booking);
  private userRepository = AppDataSource.getRepository(User);
  private serviceRepository = AppDataSource.getRepository(Service);
  private activityRepository = AppDataSource.getRepository(UserActivity);
  private businessRepository = AppDataSource.getRepository(Business);
  private notificationService = new NotificationService();

  private async getApprovedServiceOrThrow(serviceId: string): Promise<Service> {
    const service = await this.serviceRepository.findOne({
      where: { id: serviceId },
      relations: ['category', 'location', 'bookings'],
    });

    if (!service) {
      throw new Error('Service not found');
    }

    if (!service.isApproved) {
      throw new Error('Service is not approved');
    }

    return service;
  }

  private async assertUserOrThrow(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new Error('User not found');
  }

  private async assertBookingOwnershipOrThrow(userId: string, bookingId: string): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId, userId },
      relations: ['service', 'service.location'],
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    return booking;
  }

  private async assertBusinessOwnerForBookingOrThrow(ownerId: string, bookingId: string): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId },
      relations: ['service', 'service.location'],
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    const businessId =
      booking.service?.businessId ?? booking.service?.locationId ?? booking.service?.location?.id;

    if (!businessId) {
      throw new Error('Access denied. You do not own this booking.');
    }

    const business = await this.businessRepository.findOne({
      where: { id: businessId, ownerId },
      select: ['id'],
    });

    if (!business) {
      throw new Error('Access denied. You do not own this booking.');
    }

    return booking;
  }

  private async assertNoConflictingBooking(
    service: Service,
    bookingDate: Date,
    excludeBookingId?: string
  ): Promise<void> {
    const serviceDurationMinutes = getServiceDurationMinutes(service);
    const nextStart = new Date(bookingDate);
    const nextEnd = addMinutes(nextStart, serviceDurationMinutes);

    const bookings = await this.bookingRepository.find({
      where: {
        serviceId: service.id,
        status: 'confirmed',
      },
      relations: ['service'],
      order: { bookingDate: 'ASC' },
    });

    const hasConflict = bookings.some((booking) => {
      if (excludeBookingId && booking.id === excludeBookingId) return false;
      return bookingOverlaps(booking, nextStart, nextEnd, serviceDurationMinutes);
    });

    if (hasConflict) {
      throw new Error('Selected time slot is not available');
    }
  }

  private buildAvailableSlots(service: Service, date: Date): AvailableSlotResponse {
    const workingHours = getServiceWorkingHoursForDate(service, date);
    if (!workingHours) {
      return {
        serviceId: service.id,
        date: date.toISOString().slice(0, 10),
        slotDurationMinutes: getServiceDurationMinutes(service),
        workingHours: null,
        slots: [],
      };
    }

    const slotDurationMinutes = getServiceDurationMinutes(service);
    const startMinutes = parseTimeToMinutes(workingHours.start);
    const endMinutes = parseTimeToMinutes(workingHours.end);

    if (startMinutes === null || endMinutes === null || startMinutes >= endMinutes) {
      return {
        serviceId: service.id,
        date: date.toISOString().slice(0, 10),
        slotDurationMinutes,
        workingHours,
        slots: [],
      };
    }

    const now = new Date();
    const isToday = isSameDay(date, now);
    const serviceBookings = Array.isArray(service.bookings)
      ? service.bookings.filter((booking) => booking.status === 'confirmed')
      : [];

    const slots: string[] = [];
    const stepMinutes = 30;

    for (let minutes = startMinutes; minutes + slotDurationMinutes <= endMinutes; minutes += stepMinutes) {
      const slotStart = new Date(date);
      slotStart.setHours(0, 0, 0, 0);
      slotStart.setMinutes(minutes);

      const slotEnd = addMinutes(slotStart, slotDurationMinutes);

      if (isToday && slotStart.getTime() <= now.getTime()) continue;

      const hasConflict = serviceBookings.some((booking) => {
        const bookingStart = new Date(booking.bookingDate);
        const bookingEnd = addMinutes(bookingStart, slotDurationMinutes);
        return bookingStart < slotEnd && slotStart < bookingEnd;
      });

      if (!hasConflict) {
        slots.push(formatMinutesToTime(minutes));
      }
    }

    return {
      serviceId: service.id,
      date: date.toISOString().slice(0, 10),
      slotDurationMinutes,
      workingHours,
      slots,
    };
  }

  /**
   * Create a new booking
   */
  async createBooking(
    userId: string,
    serviceId: string,
    bookingDate: Date,
    notes?: string
  ) {
    await this.assertUserOrThrow(userId);

    const service = await this.getApprovedServiceOrThrow(serviceId);

    const now = new Date();
    if (!(bookingDate instanceof Date) || Number.isNaN(bookingDate.getTime())) {
      throw new Error('Booking date is invalid');
    }

    if (bookingDate.getTime() <= now.getTime()) {
      throw new Error('Booking date must be in the future');
    }

    const workingHours = getServiceWorkingHoursForDate(service, bookingDate);
    if (!workingHours) {
      throw new Error('Selected date is not available');
    }

    const slotDurationMinutes = getServiceDurationMinutes(service);
    const startMinutes = parseTimeToMinutes(workingHours.start);
    const endMinutes = parseTimeToMinutes(workingHours.end);

    if (startMinutes === null || endMinutes === null) {
      throw new Error('Working hours are invalid');
    }

    const bookingMinutes = bookingDate.getHours() * 60 + bookingDate.getMinutes();
    const bookingEndsAt = addMinutes(bookingDate, slotDurationMinutes);

    if (bookingMinutes < startMinutes || bookingEndsAt.getHours() * 60 + bookingEndsAt.getMinutes() > endMinutes) {
      throw new Error('Selected time slot is outside working hours');
    }

    await this.assertNoConflictingBooking(service, bookingDate);

    const booking = this.bookingRepository.create({
      userId,
      serviceId,
      bookingDate,
      notes,
      status: 'confirmed',
      cancelReason: null,
    });

    const saved = await this.bookingRepository.save(booking);

    await this.activityRepository.save({
      userId,
      action: 'book',
      entityType: 'service',
      entityId: serviceId,
      metadata: { bookingDate: bookingDate.toISOString(), bookingId: saved.id },
    });

    await this.activityRepository.save({
      userId,
      action: 'book',
      entityType: 'category',
      entityId: service.categoryId,
      metadata: { bookingDate: bookingDate.toISOString(), bookingId: saved.id },
    });

    return saved;
  }

  /**
   * Get user's bookings
   */
  async getUserBookings(userId: string, status?: string) {
    const where: any = { userId };
    if (status) {
      where.status = status;
    }

    const bookings = await this.bookingRepository.find({
      where,
      relations: ['service', 'service.category', 'service.location'],
      order: { bookingDate: 'ASC' },
    });

    return bookings.map((booking) => ({
      id: booking.id,
      userId: booking.userId,
      serviceId: booking.serviceId,
      businessId: booking.service?.businessId ?? booking.service?.locationId ?? booking.service?.location?.id,
      bookingDate: booking.bookingDate,
      status: booking.status,
      notes: booking.notes,
      cancelReason: booking.cancelReason ?? undefined,
      service: booking.service,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    }));
  }

  /**
   * Get a booking by id
   */
  async getBookingById(userId: string, bookingId: string) {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId, userId },
      relations: ['service', 'service.category', 'service.location'],
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    return {
      id: booking.id,
      userId: booking.userId,
      serviceId: booking.serviceId,
      businessId: booking.service?.businessId ?? booking.service?.locationId ?? booking.service?.location?.id,
      bookingDate: booking.bookingDate,
      status: booking.status,
      notes: booking.notes,
      cancelReason: booking.cancelReason ?? undefined,
      service: booking.service,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    };
  }

  /**
   * Get available time slots for a service on a given date
   */
  async getAvailableSlots(serviceId: string, date: Date): Promise<AvailableSlotResponse> {
    const service = await this.getApprovedServiceOrThrow(serviceId);
    return this.buildAvailableSlots(service, date);
  }

  /**
   * Update booking status
   */
  async updateBookingStatus(bookingId: string, status: BookingStatus) {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId },
      relations: ['service', 'service.location'],
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.status === 'completed' && status !== 'completed') {
      throw new Error('Cannot change status of completed booking');
    }

    if (booking.status === 'cancelled') {
      throw new Error('Cannot change status of cancelled booking');
    }

    booking.status = status;
    await this.bookingRepository.save(booking);

    return booking;
  }

  async updateBookingStatusForBusinessOwner(ownerId: string, bookingId: string, status: BookingStatus) {
    const booking = await this.assertBusinessOwnerForBookingOrThrow(ownerId, bookingId);

    if (booking.status === 'completed' && status !== 'completed') {
      throw new Error('Cannot change status of completed booking');
    }

    if (booking.status === 'cancelled') {
      throw new Error('Cannot change status of cancelled booking');
    }

    if (booking.status === status) {
      return booking;
    }

    booking.status = status;
    const saved = await this.bookingRepository.save(booking);

    const businessId =
      booking.service?.businessId ?? booking.service?.locationId ?? booking.service?.location?.id;

    if (booking.userId && businessId) {
      const statusLabels: Record<BookingStatus, string> = {
        pending: 'хүлээгдэж буй',
        confirmed: 'баталгаажсан',
        completed: 'дууссан',
        cancelled: 'цуцлагдсан',
      };

      const serviceName = booking.service?.name ?? 'захиалга';
      await this.notificationService.createNotification({
        recipientId: booking.userId,
        actorId: ownerId,
        type: 'booking_status_changed',
        title: 'Захиалгын төлөв шинэчлэгдлээ',
        message: `Таны “${serviceName}” захиалга ${statusLabels[status]} боллоо.`,
        link: '/bookings',
        businessId,
        serviceId: booking.serviceId,
        eventKey: `booking_status:${booking.id}:${status}:${booking.userId}`,
      });
    }

    return saved;
  }

  /**
   * Reschedule booking (user action)
   */
  async rescheduleBooking(
    userId: string,
    bookingId: string,
    bookingDate: Date,
    notes?: string
  ) {
    const booking = await this.assertBookingOwnershipOrThrow(userId, bookingId);
    const service = await this.getApprovedServiceOrThrow(booking.serviceId);

    if (booking.status !== 'pending' && booking.status !== 'confirmed') {
      throw new Error('Cannot reschedule this booking');
    }

    if (!(bookingDate instanceof Date) || Number.isNaN(bookingDate.getTime())) {
      throw new Error('Booking date is invalid');
    }

    if (bookingDate.getTime() <= new Date().getTime()) {
      throw new Error('Booking date must be in the future');
    }

    const workingHours = getServiceWorkingHoursForDate(service, bookingDate);
    if (!workingHours) {
      throw new Error('Selected date is not available');
    }

    const slotDurationMinutes = getServiceDurationMinutes(service);
    const startMinutes = parseTimeToMinutes(workingHours.start);
    const endMinutes = parseTimeToMinutes(workingHours.end);

    if (startMinutes === null || endMinutes === null) {
      throw new Error('Working hours are invalid');
    }

    const bookingMinutes = bookingDate.getHours() * 60 + bookingDate.getMinutes();
    const bookingEndsAt = addMinutes(bookingDate, slotDurationMinutes);

    if (bookingMinutes < startMinutes || bookingEndsAt.getHours() * 60 + bookingEndsAt.getMinutes() > endMinutes) {
      throw new Error('Selected time slot is outside working hours');
    }

    await this.assertNoConflictingBooking(service, bookingDate, bookingId);

    booking.bookingDate = bookingDate;
    booking.notes = typeof notes === 'string' && notes.trim().length > 0 ? notes.trim() : booking.notes;
    booking.cancelReason = booking.cancelReason ?? null;

    const saved = await this.bookingRepository.save(booking);

    await this.activityRepository.save({
      userId,
      action: 'book',
      entityType: 'service',
      entityId: booking.serviceId,
      metadata: {
        bookingId: booking.id,
        bookingDate: bookingDate.toISOString(),
        action: 'reschedule',
      },
    });

    return saved;
  }

  /**
   * Cancel booking (user action)
   */
  async cancelBooking(userId: string, bookingId: string, reason?: string) {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId, userId },
      relations: ['service'],
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.status !== 'pending' && booking.status !== 'confirmed') {
      throw new Error('Cannot cancel this booking');
    }

    const twentyFourHoursFromNow = new Date();
    twentyFourHoursFromNow.setHours(twentyFourHoursFromNow.getHours() + 24);

    if (booking.bookingDate <= twentyFourHoursFromNow) {
      throw new Error('Cannot cancel booking less than 24 hours in advance');
    }

    booking.status = 'cancelled';
    booking.cancelReason = typeof reason === 'string' && reason.trim().length > 0 ? reason.trim() : booking.cancelReason ?? null;
    await this.bookingRepository.save(booking);

    await this.activityRepository.save({
      userId,
      action: 'book',
      entityType: 'service',
      entityId: booking.serviceId,
      metadata: {
        bookingId: booking.id,
        action: 'cancel',
        reason: booking.cancelReason ?? undefined,
      },
    });

    return booking;
  }

  /**
   * Get service bookings (for business owners)
   */
  async getServiceBookings(serviceId: string, date?: Date) {
    const where: any = { serviceId };
    if (date) {
      const startOfDayValue = new Date(date);
      startOfDayValue.setHours(0, 0, 0, 0);
      const endOfDayValue = new Date(date);
      endOfDayValue.setHours(23, 59, 59, 999);

      where.bookingDate = Between(startOfDayValue, endOfDayValue);
    }

    const bookings = await this.bookingRepository.find({
      where,
      relations: ['user', 'service', 'service.location'],
      order: { bookingDate: 'ASC' },
    });

    return bookings.map((booking) => ({
      id: booking.id,
      userId: booking.userId,
      serviceId: booking.serviceId,
      businessId: booking.service?.businessId ?? booking.service?.locationId ?? booking.service?.location?.id,
      bookingDate: booking.bookingDate,
      status: booking.status,
      notes: booking.notes,
      cancelReason: booking.cancelReason ?? undefined,
      user: booking.user,
      service: booking.service,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    }));
  }
}
