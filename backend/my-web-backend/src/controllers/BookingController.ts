import { Request, Response } from 'express';
import { BookingService } from '../services/BookingService';

type BookingEntityStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

interface BookingCreatePayload {
  serviceId: string;
  bookingDate: string;
  notes?: string;
}

interface BookingReschedulePayload {
  bookingDate: string;
  notes?: string;
}

interface BookingCancelPayload {
  reason?: string;
}

interface BookingStatusUpdatePayload {
  status: BookingEntityStatus;
}

interface BookingResponseDTO {
  id: string;
  userId: string;
  serviceId: string;
  businessId?: string;
  bookingDate: Date;
  status: BookingEntityStatus;
  notes?: string;
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
  service?: {
    id: string;
    name: string;
    category?: {
      id: string;
      name: string;
      description?: string;
    };
    location?: {
      id: string;
      name: string;
      address: string;
      city: string;
      latitude?: number | null;
      longitude?: number | null;
    };
  };
}

interface AvailableSlotsResponse {
  serviceId: string;
  date: string;
  slotDurationMinutes: number;
  workingHours: { start: string; end: string } | null;
  slots: string[];
}

const isBookingCreatePayload = (body: unknown): body is BookingCreatePayload => {
  if (!body || typeof body !== 'object') return false;
  const payload = body as Record<string, unknown>;
  return typeof payload.serviceId === 'string' && typeof payload.bookingDate === 'string';
};

const isBookingReschedulePayload = (body: unknown): body is BookingReschedulePayload => {
  if (!body || typeof body !== 'object') return false;
  const payload = body as Record<string, unknown>;
  return typeof payload.bookingDate === 'string';
};

const isBookingStatusUpdatePayload = (body: unknown): body is BookingStatusUpdatePayload => {
  if (!body || typeof body !== 'object') return false;
  const payload = body as Record<string, unknown>;
  return ['pending', 'confirmed', 'completed', 'cancelled'].includes(String(payload.status));
};

const toBookingResponse = (booking: any): BookingResponseDTO => ({
  id: booking.id,
  userId: booking.userId,
  serviceId: booking.serviceId,
  businessId: booking.businessId,
  bookingDate: booking.bookingDate,
  status: booking.status as BookingEntityStatus,
  notes: booking.notes ?? undefined,
  cancelReason: booking.cancelReason ?? undefined,
  createdAt: booking.createdAt,
  updatedAt: booking.updatedAt,
  service: booking.service
    ? {
        id: booking.service.id,
        name: booking.service.name,
        category: booking.service.category
          ? {
              id: booking.service.category.id,
              name: booking.service.category.name,
              description: booking.service.category.description ?? undefined,
            }
          : undefined,
        location: booking.service.location
          ? {
              id: booking.service.location.id,
              name: booking.service.location.name,
              address: booking.service.location.address,
              city: booking.service.location.city,
              latitude: booking.service.location.latitude ?? null,
              longitude: booking.service.location.longitude ?? null,
            }
          : undefined,
      }
    : undefined,
});

const toAvailableSlotsResponse = (payload: {
  serviceId: string;
  date: string;
  slotDurationMinutes: number;
  workingHours: { start: string; end: string } | null;
  slots: string[];
}): AvailableSlotsResponse => payload;

/**
 * Booking Controller
 * Handles HTTP requests for service bookings
 */
export class BookingController {
  private bookingService = new BookingService();

  /**
   * Create a new booking
   * POST /api/bookings
   * Body: { serviceId: string, bookingDate: string (ISO), notes?: string }
   */
  async createBooking(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const body = req.body as unknown;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!isBookingCreatePayload(body)) {
        return res.status(400).json({
          success: false,
          message: 'Service ID and booking date are required',
        });
      }

      const booking = await this.bookingService.createBooking(
        userId,
        body.serviceId,
        new Date(body.bookingDate),
        body.notes
      );

      return res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        data: {
          booking: toBookingResponse(booking),
        },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to create booking',
      });
    }
  }

  /**
   * Get user's bookings
   * GET /api/bookings
   * Query: { status?: string }
   */
  async getUserBookings(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { status } = req.query;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const bookings = await this.bookingService.getUserBookings(userId, status as string);

      return res.status(200).json({
        success: true,
        message: `Found ${bookings.length} bookings`,
        data: {
          bookings,
          count: bookings.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch bookings',
      });
    }
  }

  /**
   * Get booking by id
   * GET /api/bookings/:bookingId
   */
  async getBookingById(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { bookingId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const booking = await this.bookingService.getBookingById(userId, bookingId);

      return res.status(200).json({
        success: true,
        message: 'Booking retrieved successfully',
        data: {
          booking,
        },
      });
    } catch (error: any) {
      return res.status(404).json({
        success: false,
        message: error.message || 'Failed to fetch booking',
      });
    }
  }

  /**
   * Get available slots for a service
   * GET /api/bookings/slots/:serviceId?date=YYYY-MM-DD
   */
  async getAvailableSlots(req: Request, res: Response) {
    try {
      const { serviceId } = req.params;
      const { date } = req.query;

      if (typeof date !== 'string' || !date.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Date is required',
        });
      }

      const parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Date is invalid',
        });
      }

      const slots = await this.bookingService.getAvailableSlots(serviceId, parsedDate);

      return res.status(200).json({
        success: true,
        message: 'Available slots retrieved successfully',
        data: toAvailableSlotsResponse(slots),
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to fetch available slots',
      });
    }
  }

  /**
   * Reschedule a booking
   * PATCH /api/bookings/:bookingId/reschedule
   */
  async rescheduleBooking(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { bookingId } = req.params;
      const body = req.body as unknown;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!isBookingReschedulePayload(body)) {
        return res.status(400).json({
          success: false,
          message: 'Booking date is required',
        });
      }

      const booking = await this.bookingService.rescheduleBooking(
        userId,
        bookingId,
        new Date(body.bookingDate),
        body.notes
      );

      return res.status(200).json({
        success: true,
        message: 'Booking rescheduled successfully',
        data: {
          booking: toBookingResponse(booking),
        },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to reschedule booking',
      });
    }
  }

  /**
   * Cancel a booking
   * PUT /api/bookings/:bookingId/cancel
   */
  async cancelBooking(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { bookingId } = req.params;
      const body = req.body as BookingCancelPayload | undefined;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const booking = await this.bookingService.cancelBooking(userId, bookingId, body?.reason);

      return res.status(200).json({
        success: true,
        message: 'Booking cancelled successfully',
        data: {
          booking: toBookingResponse(booking),
        },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to cancel booking',
      });
    }
  }

  /**
   * Update booking status (for business owners)
   * PATCH /api/bookings/:bookingId/status
   * Body: { status: 'pending' | 'confirmed' | 'completed' | 'cancelled' }
   */
  async updateBookingStatusForBusinessOwner(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { bookingId } = req.params;
      const body = req.body as unknown;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!isBookingStatusUpdatePayload(body)) {
        return res.status(400).json({
          success: false,
          message: 'Status is required',
        });
      }

      const booking = await this.bookingService.updateBookingStatusForBusinessOwner(
        userId,
        bookingId,
        body.status
      );

      return res.status(200).json({
        success: true,
        message: 'Booking status updated successfully',
        data: {
          booking: toBookingResponse(booking),
        },
      });
    } catch (error: any) {
      const status = typeof error?.status === 'number' ? error.status : 400;
      return res.status(status).json({
        success: false,
        message: error.message || 'Failed to update booking status',
      });
    }
  }

  /**
   * Get service bookings (for business owners)
   * GET /api/bookings/service/:serviceId
   * Query: { date?: string (YYYY-MM-DD) }
   */
  async getServiceBookings(req: Request, res: Response) {
    try {
      const { serviceId } = req.params;
      const { date } = req.query;

      const bookings = await this.bookingService.getServiceBookings(
        serviceId,
        typeof date === 'string' ? new Date(date) : undefined
      );

      return res.status(200).json({
        success: true,
        message: `Found ${bookings.length} bookings for this service`,
        data: {
          bookings,
          count: bookings.length,
        },
      });
    } catch (error: unknown) {
      return res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch service bookings',
      });
    }
  }
}
