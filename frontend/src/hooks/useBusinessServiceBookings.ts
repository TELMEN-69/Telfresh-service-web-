import { useEffect, useMemo, useState } from 'react';
import { bookingApi } from '../services/api';
import { Booking, ServiceSummary } from '../types';

type LoadState = {
  bookings: Booking[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

function parseDateTime(booking: Booking): Date | null {
  if (booking.bookingDate) {
    const raw = booking.bookingDate instanceof Date ? booking.bookingDate : new Date(booking.bookingDate);
    if (!Number.isNaN(raw.getTime())) return raw;
  }

  if (booking.date && booking.time) {
    const raw = new Date(`${booking.date}T${booking.time}`);
    if (!Number.isNaN(raw.getTime())) return raw;
  }

  return null;
}

export function useBusinessServiceBookings(services: ServiceSummary[], enabled: boolean = true): LoadState {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const serviceIds = useMemo(() => {
    return Array.from(new Set(services.map((service) => service.id).filter(Boolean)));
  }, [services]);

  const refetch = async () => {
    if (!enabled) {
      setBookings([]);
      return;
    }

    if (serviceIds.length === 0) {
      setBookings([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const results = await Promise.all(serviceIds.map((id) => bookingApi.fetchServiceBookings(id)));
      const flattened = results.flat();

      const normalized = flattened
        .filter((booking) => booking && booking.serviceId)
        .map((booking) => {
          const dt = parseDateTime(booking);
          const date = dt ? dt.toISOString().slice(0, 10) : booking.date;
          const time = dt ? `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : booking.time;

          return {
            ...booking,
            date,
            time,
          };
        });

      setBookings(normalized);
    } catch (e) {
      setBookings([]);
      setError(e instanceof Error ? e.message : 'Захиалгуудыг ачаалж чадсангүй');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, serviceIds.join('|')]);

  return { bookings, loading, error, refetch };
}
