import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle,
  Clock,
  Loader2,
  MapPin,
  Phone,
  X,
  XCircle,
} from 'lucide-react';
import { bookingApi } from '../services/api';
import { useAppContext } from '../context/AppContext';
import type { Booking, BookingEntityStatus } from '../types';

type BookingGroupItem = {
  booking: Booking;
  displayStatus: BookingEntityStatus;
};

type BookingAction =
  | { type: 'reschedule'; booking: Booking }
  | { type: 'cancel'; booking: Booking }
  | null;

function getBookingDateTime(booking: Booking): { date: string; time: string; dateTime: Date | null } {
  if (booking.bookingDate) {
    const parsed = new Date(booking.bookingDate);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        dateTime: parsed,
        date: parsed.toISOString().slice(0, 10),
        time: `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`,
      };
    }
  }

  if (booking.date && booking.time) {
    const parsed = new Date(`${booking.date}T${booking.time}`);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        dateTime: parsed,
        date: booking.date,
        time: booking.time,
      };
    }
  }

  return {
    dateTime: null,
    date: booking.date || '',
    time: booking.time || '',
  };
}

function formatDateTime(date: string, time: string) {
  const dateTime = new Date(`${date}T${time}`);
  return {
    date: dateTime.toLocaleDateString(),
    time: dateTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export default function BookingsPage() {
  const location = useLocation();
  const { bookings, businesses } = useAppContext();
  const showSuccess = location.state?.success;

  const [action, setAction] = useState<BookingAction>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pageError, setPageError] = useState('');

  const bookingGroups = useMemo(() => {
    const now = new Date();

    const upcoming: BookingGroupItem[] = bookings
      .filter((booking) => {
        if (booking.status !== 'confirmed') return false;
        const { dateTime } = getBookingDateTime(booking);
        return dateTime ? dateTime >= now : false;
      })
      .map((booking) => ({ booking, displayStatus: 'confirmed' }));

    const completed: BookingGroupItem[] = bookings
      .filter((booking) => {
        if (booking.status !== 'confirmed') return false;
        const { dateTime } = getBookingDateTime(booking);
        return dateTime ? dateTime < now : false;
      })
      .map((booking) => ({ booking, displayStatus: 'completed' }));

    const cancelled: BookingGroupItem[] = bookings
      .filter((booking) => booking.status === 'cancelled')
      .map((booking) => ({ booking, displayStatus: 'cancelled' }));

    return { upcoming, completed, cancelled };
  }, [bookings]);

  const getBusinessForBooking = (businessId?: string) => {
    if (!businessId) return undefined;
    return businesses.find((b) => b.id === businessId);
  };

  const getServiceForBooking = (businessId?: string, serviceId?: string) => {
    if (!businessId || !serviceId) return undefined;
    const business = getBusinessForBooking(businessId);
    return business?.services.find((s) => s.id === serviceId);
  };

  const getStatusIcon = (status: BookingEntityStatus) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="h-4 w-4 text-emerald-400" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-400" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-blue-400" />;
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-400" />;
    }
  };

  const getStatusLabel = (status: BookingEntityStatus) => {
    switch (status) {
      case 'confirmed':
        return 'Баталгаажсан';
      case 'cancelled':
        return 'Цуцлагдсан';
      case 'completed':
        return 'Дууссан';
      default:
        return 'Статус тодорхойгүй';
    }
  };

  const getStatusColor = (status: BookingEntityStatus) => {
    switch (status) {
      case 'confirmed':
        return 'bg-emerald-500/20 text-emerald-300';
      case 'cancelled':
        return 'bg-red-500/20 text-red-300';
      case 'completed':
        return 'bg-blue-500/20 text-blue-300';
      default:
        return 'bg-yellow-500/20 text-yellow-300';
    }
  };

  const closeAction = () => {
    setAction(null);
    setSelectedDate('');
    setSelectedTime('');
    setNotes('');
    setCancelReason('');
    setAvailableSlots([]);
    setSlotsLoading(false);
    setPageError('');
  };

  const openReschedule = (booking: Booking) => {
    const { date, time } = getBookingDateTime(booking);
    setAction({ type: 'reschedule', booking });
    setSelectedDate(date);
    setSelectedTime(time);
    setNotes(booking.notes ?? '');
    setCancelReason('');
    setPageError('');
  };

  const openCancel = (booking: Booking) => {
    setAction({ type: 'cancel', booking });
    setCancelReason('');
    setNotes('');
    setSelectedDate('');
    setSelectedTime('');
    setAvailableSlots([]);
    setPageError('');
  };

  useEffect(() => {
    if (!action || action.type !== 'reschedule') {
      setAvailableSlots([]);
      return;
    }

    if (!selectedDate || !action.booking.serviceId) {
      setAvailableSlots([]);
      return;
    }

    let cancelled = false;
    setSlotsLoading(true);

    void (async () => {
      try {
        const payload = await bookingApi.fetchAvailableSlots(action.booking.serviceId, selectedDate);
        if (cancelled) return;
        setAvailableSlots(Array.isArray(payload.slots) ? payload.slots : []);
      } catch (error) {
        if (!cancelled) {
          setAvailableSlots([]);
          setPageError(error instanceof Error ? error.message : 'Боломжит цаг ачаалж чадсангүй.');
        }
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [action, selectedDate]);

  useEffect(() => {
    if (!action || action.type !== 'reschedule') return;
    if (availableSlots.length === 0) {
      setSelectedTime('');
      return;
    }

    if (!availableSlots.includes(selectedTime)) {
      setSelectedTime(availableSlots[0]!);
    }
  }, [action, availableSlots, selectedTime]);

  const handleSubmit = async () => {
    if (!action) return;

    setSubmitting(true);
    setPageError('');

    try {
      if (action.type === 'reschedule') {
        if (!selectedDate || !selectedTime) {
          throw new Error('Огноо, цаг сонгоно уу.');
        }

        const bookingDate = new Date(`${selectedDate}T${selectedTime}`);
        if (Number.isNaN(bookingDate.getTime())) {
          throw new Error('Сонгосон огноо/цаг буруу байна.');
        }

        await bookingApi.rescheduleBooking(action.booking.id, {
          bookingDate: bookingDate.toISOString(),
          notes: notes.trim() || undefined,
        });

        window.dispatchEvent(new Event('telfresh_bookings_updated'));
        closeAction();
      } else {
        await bookingApi.cancelBooking(action.booking.id, {
          reason: cancelReason.trim() || undefined,
        });

        window.dispatchEvent(new Event('telfresh_bookings_updated'));
        closeAction();
      }
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Үйлдэл амжилтгүй боллоо.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {showSuccess && (
        <div className="mb-6 rounded-[2rem] border border-emerald-500/20 bg-emerald-500/5 p-6">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-6 w-6 text-emerald-400" />
            <div>
              <h3 className="font-semibold text-emerald-300">Захиалга баталгаажлаа!</h3>
              <p className="text-sm text-slate-400">Таны цагийн захиалга амжилттай хийгдлээ.</p>
            </div>
          </div>
        </div>
      )}

      {pageError ? (
        <div className="mb-6 rounded-[2rem] border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-200">
          {pageError}
        </div>
      ) : null}

      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <h1 className="text-4xl font-semibold text-white">Захиалгууд</h1>
          <p className="mt-3 text-slate-400">
            Цагийн захиалгаа хянаж, шаардлагатай бол дахин тов гаргаж, бүх дээд зэрэглэлийн захиалгыг цагтаа амжуулна.
          </p>
        </div>

        <div className="grid gap-6">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">Удахгүй болох нь</h2>
            <div className="mt-6 space-y-4">
              {bookingGroups.upcoming.length === 0 ? (
                <p className="text-slate-400">Одоогоор удахгүй болох захиалга алга.</p>
              ) : (
                bookingGroups.upcoming.map(({ booking, displayStatus }) => {
                  const service = getServiceForBooking(booking.businessId, booking.serviceId);
                  const business = getBusinessForBooking(booking.businessId);
                  const { date, time } = getBookingDateTime(booking);
                  const pretty = date && time ? formatDateTime(date, time) : null;

                  return (
                    <div
                      key={booking.id}
                      className="grid gap-4 rounded-3xl border border-slate-800/70 bg-slate-900/80 p-5 md:grid-cols-[1fr_auto]"
                    >
                      <div>
                        <p className="text-base font-semibold text-white">
                          {service?.name || 'Үйлчилгээ тодорхойгүй'}
                        </p>
                        <p className="text-sm text-slate-400">{business?.name || 'Байгууллага тодорхойгүй'}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-400">
                          <div className="flex items-center gap-1">
                            <CalendarDays className="h-4 w-4" />
                            {pretty?.date || date}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {pretty?.time || time}
                          </div>
                          <div className="flex items-center gap-1">
                            <span>₮{service?.price.toLocaleString()}</span>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          {getStatusIcon(displayStatus)}
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs ${getStatusColor(displayStatus)}`}
                          >
                            {getStatusLabel(displayStatus)}
                          </span>
                        </div>

                        {booking.customerNotes ? (
                          <div className="mt-4 rounded-3xl bg-slate-900/70 p-3 text-sm text-slate-300">
                            <span className="font-semibold text-white">Захиалагчийн тэмдэглэл: </span>
                            {booking.customerNotes}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-col items-end gap-3 md:items-end">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openReschedule(booking)}
                            className="rounded-full border border-slate-700/80 px-4 py-2 text-sm text-slate-200 transition hover:border-emerald-400"
                          >
                            Дахин товлох
                          </button>
                          <button
                            onClick={() => openCancel(booking)}
                            className="rounded-full border border-red-500/50 px-4 py-2 text-sm text-red-300 transition hover:bg-red-500/10"
                          >
                            Цуцлах
                          </button>
                        </div>

                        <div className="text-right text-sm text-slate-400">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {business?.address}
                          </div>
                          <div className="mt-1 flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {business?.phone}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">Дууссан</h2>
            <div className="mt-6 space-y-4">
              {bookingGroups.completed.length === 0 ? (
                <p className="text-slate-400">Дууссан захиалга алга.</p>
              ) : (
                bookingGroups.completed.map(({ booking, displayStatus }) => {
                  const service = getServiceForBooking(booking.businessId, booking.serviceId);
                  const business = getBusinessForBooking(booking.businessId);
                  const { date, time } = getBookingDateTime(booking);
                  const pretty = date && time ? formatDateTime(date, time) : null;

                  return (
                    <div
                      key={booking.id}
                      className="grid gap-4 rounded-3xl border border-slate-800/70 bg-slate-900/80 p-5 opacity-75 md:grid-cols-[1fr_auto]"
                    >
                      <div>
                        <p className="text-base font-semibold text-white">
                          {service?.name || 'Үйлчилгээ тодорхойгүй'}
                        </p>
                        <p className="text-sm text-slate-400">{business?.name || 'Байгууллага тодорхойгүй'}</p>

                        <div className="mt-2 flex items-center gap-4 text-sm text-slate-400">
                          <div className="flex items-center gap-1">
                            <CalendarDays className="h-4 w-4" />
                            {pretty?.date || date}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {pretty?.time || time}
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          {getStatusIcon(displayStatus)}
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs ${getStatusColor(displayStatus)}`}
                          >
                            {getStatusLabel(displayStatus)}
                          </span>
                        </div>

                        {booking.customerNotes ? (
                          <div className="mt-4 rounded-3xl bg-slate-900/70 p-3 text-sm text-slate-300">
                            <span className="font-semibold text-white">Захиалагчийн тэмдэглэл: </span>
                            {booking.customerNotes}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">Цуцлагдсан</h2>
            <div className="mt-6 space-y-4">
              {bookingGroups.cancelled.length === 0 ? (
                <p className="text-slate-400">Цуцлагдсан захиалга алга.</p>
              ) : (
                bookingGroups.cancelled.map(({ booking, displayStatus }) => {
                  const service = getServiceForBooking(booking.businessId, booking.serviceId);
                  const business = getBusinessForBooking(booking.businessId);
                  const { date, time } = getBookingDateTime(booking);
                  const pretty = date && time ? formatDateTime(date, time) : null;

                  return (
                    <div
                      key={booking.id}
                      className="grid gap-4 rounded-3xl border border-slate-800/70 bg-slate-900/80 p-5 opacity-60 md:grid-cols-[1fr_auto]"
                    >
                      <div>
                        <p className="text-base font-semibold text-white">
                          {service?.name || 'Үйлчилгээ тодорхойгүй'}
                        </p>
                        <p className="text-sm text-slate-400">{business?.name || 'Байгууллага тодорхойгүй'}</p>

                        <div className="mt-2 flex items-center gap-4 text-sm text-slate-400">
                          <div className="flex items-center gap-1">
                            <CalendarDays className="h-4 w-4" />
                            {pretty?.date || date}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {pretty?.time || time}
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          {getStatusIcon(displayStatus)}
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs ${getStatusColor(displayStatus)}`}
                          >
                            {getStatusLabel(displayStatus)}
                          </span>
                        </div>

                        {booking.customerNotes ? (
                          <div className="mt-4 rounded-3xl bg-slate-900/70 p-3 text-sm text-slate-300">
                            <span className="font-semibold text-white">Захиалагчийн тэмдэглэл: </span>
                            {booking.customerNotes}
                          </div>
                        ) : null}

                        {booking.cancelReason ? (
                          <div className="mt-4 rounded-3xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">
                            <span className="font-semibold text-white">Цуцлах шалтгаан: </span>
                            {booking.cancelReason}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {action ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xl rounded-[2rem] border border-slate-800/90 bg-slate-950/95 p-6 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-semibold text-white">
                  {action.type === 'reschedule' ? 'Дахин товлох' : 'Захиалга цуцлах'}
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  {action.booking.service?.name || 'Сонгосон захиалга'} дээр хийх үйлдлээ баталгаажуулна уу.
                </p>
              </div>

              <button
                onClick={closeAction}
                disabled={submitting}
                className="rounded-full border border-slate-700 bg-slate-900/50 p-2 text-slate-200 transition hover:border-emerald-400 disabled:opacity-50"
                aria-label="Хаах"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {action.type === 'reschedule' ? (
              <div className="mt-6 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">Огноо</label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedTime('');
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">Цаг</label>
                  {slotsLoading ? (
                    <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Цагууд ачаалж байна...
                    </div>
                  ) : availableSlots.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-slate-400">
                      Боломжит цаг олдсонгүй.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {availableSlots.map((slot) => (
                        <button
                          key={slot}
                          onClick={() => setSelectedTime(slot)}
                          className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                            selectedTime === slot
                              ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                              : 'border-slate-700 bg-slate-900/50 text-white hover:border-slate-600'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">Тэмдэглэл</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
                    placeholder="Нэмэлт хүсэлт байвал бичнэ үү"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                <div className="rounded-[1.5rem] border border-red-500/20 bg-red-500/5 p-4 text-sm text-slate-300">
                  24 цагийн доторх захиалгыг цуцлах боломжгүй.
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">Цуцлах шалтгаан</label>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    rows={4}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
                    placeholder="Цуцлах шалтгаанаа оруулна уу"
                  />
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                onClick={closeAction}
                disabled={submitting}
                className="rounded-full border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 disabled:opacity-50"
              >
                Болих
              </button>

              <button
                onClick={() => void handleSubmit()}
                disabled={
                  submitting ||
                  (action.type === 'reschedule' && (!selectedDate || !selectedTime || slotsLoading)) ||
                  (action.type === 'cancel' && action.booking.status !== 'confirmed' && action.booking.status !== 'pending')
                }
                className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  action.type === 'reschedule'
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-red-500 text-white hover:bg-red-400'
                }`}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {action.type === 'reschedule' ? 'Хадгалах' : 'Цуцлах'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
