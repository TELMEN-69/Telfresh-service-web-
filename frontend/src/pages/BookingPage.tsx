import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, CheckCircle, Clock, Loader2, User, X } from 'lucide-react';
import { bookingApi, serviceApi } from '../services/api';
import { BookingCreatePayload, BookingEntityStatus, Service } from '../types';
import { fallbackServices } from '../data/fallbackServices';
import { useAppContext } from '../context/AppContext';
import { formatDurationMinutes, getSlotDurationMinutesForBooking } from '../utils/duration';

type BookingStep = 'service' | 'date' | 'time' | 'details' | 'confirm';

interface BookingFormData {
  service: Service | null;
  date: string;
  time: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
}

interface ServiceBookingRecord {
  bookingDate?: string | Date;
  time?: string;
  status: BookingEntityStatus;
  notes?: string;
}

const STEPS: BookingStep[] = ['service', 'date', 'time', 'details', 'confirm'];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

const DEFAULT_WORKING_HOURS = { start: '10:00', end: '20:00' } as const;

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function getWorkingHoursRange(
  workingHours?: Service['workingHours']
): { start: string; end: string } | null {
  if (!workingHours) return null;

  if (typeof workingHours === 'string') {
    const match = workingHours.match(/(\d{2}:\d{2}).*?(\d{2}:\d{2})/);
    if (!match) return null;
    return { start: match[1], end: match[2] };
  }

  const firstEntry = Object.values(workingHours)[0];
  if (!firstEntry) return null;

  return {
    start: firstEntry.open,
    end: firstEntry.close,
  };
}

function normalizeBookings(bookings: unknown): ServiceBookingRecord[] {
  if (!Array.isArray(bookings)) return [];
  return bookings.filter((booking): booking is ServiceBookingRecord => {
    if (typeof booking !== 'object' || booking === null) return false;
    const record = booking as Record<string, unknown>;
    return typeof record.status === 'string';
  });
}

export default function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, getBookingsForService } = useAppContext();

  const [service, setService] = useState<Service | null>(null);
  const [isLoadingService, setIsLoadingService] = useState(true);
  const [serviceError, setServiceError] = useState('');
  const [currentStep, setCurrentStep] = useState<BookingStep>('service');
  const [loading, setLoading] = useState(false);
  const [availableBookings, setAvailableBookings] = useState<ServiceBookingRecord[]>([]);

  const [formData, setFormData] = useState<BookingFormData>({
    service: null,
    date: '',
    time: '',
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    notes: '',
  });

  useEffect(() => {
    let active = true;

    const fetchService = async () => {
      if (!id) {
        if (active) {
          setServiceError('Үйлчилгээний ID олдсонгүй.');
          setIsLoadingService(false);
        }
        return;
      }

      setIsLoadingService(true);
      setServiceError('');

      // Fallback for demo/local services (non-UUID ids like "2")
      if (!isUUID(id)) {
        const local = fallbackServices.find((s) => s.id === id);
        if (!local) {
          if (active) {
            setServiceError('Үйлчилгээ олдсонгүй.');
            setIsLoadingService(false);
          }
          return;
        }

        setService(local);
        setFormData((prev) => ({
          ...prev,
          service: local,
          customerName: prev.customerName || user?.name || '',
          customerEmail: prev.customerEmail || user?.email || '',
          customerPhone: prev.customerPhone || user?.phone || '',
        }));
        setIsLoadingService(false);
        return;
      }

      try {
        const data = await serviceApi.fetchServiceById(id);
        if (!active) return;

        setService(data);
        setFormData((prev) => ({
          ...prev,
          service: data,
          customerName: prev.customerName || user?.name || '',
          customerEmail: prev.customerEmail || user?.email || '',
          customerPhone: prev.customerPhone || user?.phone || '',
        }));
      } catch (error) {
        if (!active) return;
        setServiceError(error instanceof Error ? error.message : 'Үйлчилгээг ачаалж чадсангүй.');
      } finally {
        if (active) setIsLoadingService(false);
      }
    };

    fetchService();

    return () => {
      active = false;
    };
  }, [id, user?.email, user?.name, user?.phone]);

  useEffect(() => {
    if (!id || !formData.date) {
      setAvailableBookings([]);
      return;
    }

    const localBookings = getBookingsForService(id, formData.date);
    setAvailableBookings(normalizeBookings(localBookings));
  }, [id, formData.date, getBookingsForService]);

  const workingHours = useMemo(
    () => getWorkingHoursRange(service?.workingHours) ?? DEFAULT_WORKING_HOURS,
    [service?.workingHours]
  );

  const serviceDurationMinutes =
    typeof service?.duration === 'number' && service.duration > 0 ? service.duration : 60;
  const slotDurationMinutes = getSlotDurationMinutesForBooking(serviceDurationMinutes);
  const displayedDuration = formatDurationMinutes(serviceDurationMinutes);
  const slotStep = 30;

  const availableTimeSlots = useMemo(() => {
    if (!workingHours) return [];

    const startMinutes = parseTimeToMinutes(workingHours.start);
    const endMinutes = parseTimeToMinutes(workingHours.end);
    const slots: string[] = [];

    for (let minutes = startMinutes; minutes + slotDurationMinutes <= endMinutes; minutes += slotStep) {
      slots.push(formatMinutesToTime(minutes));
    }

    return slots.filter((slot) => {
      const slotStart = parseTimeToMinutes(slot);
      const slotEnd = slotStart + slotDurationMinutes;

      return !availableBookings.some((booking) => {
        if (!booking.time) return false;

        const bookingStart = parseTimeToMinutes(booking.time);
        const bookingEnd = bookingStart + slotDurationMinutes;

        return !(slotEnd <= bookingStart || slotStart >= bookingEnd);
      });
    });
  }, [availableBookings, slotDurationMinutes, workingHours]);

  const stepsCompleted = STEPS.indexOf(currentStep);
  const stepLabelMap: Record<BookingStep, string> = {
    service: 'Үйлчилгээ',
    date: 'Огноо',
    time: 'Цаг',
    details: 'Мэдээлэл',
    confirm: 'Баталгаажуулах',
  };

  const effectiveService = formData.service ?? service;

  const serviceName = effectiveService?.name || 'Үйлчилгээ';
  const businessName = typeof effectiveService?.businessId === 'string' ? effectiveService.businessId : 'Байгууллага';
  const priceLabel = typeof effectiveService?.price === 'number' ? effectiveService.price.toLocaleString() : '0';

  const canProceed = useMemo(() => {
    switch (currentStep) {
      case 'service':
        return Boolean(effectiveService);
      case 'date':
        return Boolean(formData.date);
      case 'time':
        return Boolean(formData.time);
      case 'details':
        return Boolean(formData.customerName.trim()) && Boolean(formData.customerEmail.trim()) && Boolean(formData.customerPhone.trim());
      case 'confirm':
        return Boolean(effectiveService && formData.date && formData.time);
      default:
        return false;
    }
  }, [
    currentStep,
    effectiveService,
    formData.customerEmail,
    formData.customerName,
    formData.customerPhone,
    formData.date,
    formData.time,
  ]);

  const goNext = () => {
    const index = STEPS.indexOf(currentStep);
    if (index < STEPS.length - 1) {
      setCurrentStep(STEPS[index + 1]);
    }
  };

  const goBack = () => {
    const index = STEPS.indexOf(currentStep);
    if (index > 0) {
      setCurrentStep(STEPS[index - 1]);
    }
  };

  const handleConfirmBooking = async () => {
    if (!formData.service || !formData.date || !formData.time) return;
    if (!user) {
      navigate('/login');
      return;
    }

    const payload: BookingCreatePayload = {
      serviceId: formData.service.id,
      bookingDate: new Date(`${formData.date}T${formData.time}`).toISOString(),
      notes: formData.notes.trim() || undefined,
    };

    try {
      setLoading(true);
      await bookingApi.createBooking(payload);

      window.dispatchEvent(new Event('telfresh_bookings_updated'));
      navigate('/bookings', { state: { success: true } });
    } catch (error) {
      console.error('Booking failed:', error);
    } finally {
      setLoading(false);
    }
  };

  if (isLoadingService) {
    return (
      <div className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-4 py-12">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-emerald-400" />
          <p className="text-white">Захиалгын мэдээлэл ачаалж байна...</p>
        </div>
      </div>
    );
  }

  if (serviceError || !service) {
    return (
      <div className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-4 py-12">
        <div className="rounded-[2rem] border border-red-500/20 bg-slate-950/85 p-10 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <X className="mx-auto h-12 w-12 text-red-400" />
          <h2 className="mt-4 text-xl font-semibold text-white">Үйлчилгээ олдсонгүй</h2>
          <p className="mt-2 text-slate-400">
            {serviceError || 'Таны захиалах гэж буй үйлчилгээ ачаалагдаж чадсангүй.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Нүүр рүү
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="mb-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-2 text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Буцах
        </button>
        <h1 className="text-3xl font-semibold text-white">Захиалга хийх</h1>
        <p className="mt-2 text-slate-400">Хэдхэн алхамаар захиалгаа дуусгаарай.</p>
      </div>

      <div className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {STEPS.map((step, index) => {
            const isActive = step === currentStep;
            const isCompleted = index < stepsCompleted;
            const Icon =
              step === 'service'
                ? CheckCircle
                : step === 'date'
                ? Calendar
                : step === 'time'
                ? Clock
                : step === 'details'
                ? User
                : CheckCircle;

            return (
              <div key={step} className="flex flex-col items-center">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                    isCompleted
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : isActive
                      ? 'border-emerald-400 bg-emerald-400/10 text-emerald-400'
                      : 'border-slate-600 text-slate-600'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className={`mt-2 text-sm ${isActive || isCompleted ? 'text-white' : 'text-slate-400'}`}>
                  {stepLabelMap[step]}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 h-1 rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${(stepsCompleted / (STEPS.length - 1)) * 100}%` }}
          />
        </div>
      </div>

      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        {currentStep === 'service' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Үйлчилгээ сонгох</h2>
            <div className="rounded-3xl border border-slate-700/50 bg-slate-900/80 p-6">
              <h3 className="text-lg font-semibold text-white">{serviceName}</h3>
              <p className="mt-2 text-slate-400">{businessName}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <span className="text-emerald-400">₮{priceLabel}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-400">{displayedDuration}</span>
              </div>
            </div>
          </div>
        )}

        {currentStep === 'date' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Огноо сонгох</h2>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value, time: '' }))}
              min={new Date().toISOString().split('T')[0]}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
            />
          </div>
        )}

        {currentStep === 'time' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Цаг сонгох</h2>
            {!formData.date ? (
              <p className="text-slate-400">Эхлээд огноогоо сонгоно уу.</p>
            ) : availableTimeSlots.length === 0 ? (
              <p className="text-slate-400">Энэ огноонд боломжит цаг алга.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {availableTimeSlots.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => setFormData((prev) => ({ ...prev, time: slot }))}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      formData.time === slot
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
        )}

        {currentStep === 'details' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white">Таны мэдээлэл</h2>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">Нэр</label>
              <input
                type="text"
                value={formData.customerName}
                onChange={(e) => setFormData((prev) => ({ ...prev, customerName: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400"
                placeholder="Бүтэн нэрээ оруулна уу"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">И-мэйл</label>
              <input
                type="email"
                value={formData.customerEmail}
                onChange={(e) => setFormData((prev) => ({ ...prev, customerEmail: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400"
                placeholder="И-мэйлээ оруулна уу"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">Утас</label>
              <input
                type="tel"
                value={formData.customerPhone}
                onChange={(e) => setFormData((prev) => ({ ...prev, customerPhone: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400"
                placeholder="Утасны дугаараа оруулна уу"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">Тайлбар (заавал биш)</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400"
                rows={3}
                placeholder="Нэмэлт хүсэлт эсвэл тэмдэглэл"
              />
            </div>
          </div>
        )}

        {currentStep === 'confirm' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Захиалгыг баталгаажуулах</h2>
            <div className="space-y-4 rounded-3xl border border-slate-700/50 bg-slate-900/80 p-6">
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Үйлчилгээ:</span>
                <span className="font-semibold text-white">{serviceName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Огноо:</span>
                <span className="font-semibold text-white">{formData.date}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Цаг:</span>
                <span className="font-semibold text-white">{formData.time}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Хугацаа:</span>
                <span className="font-semibold text-white">{displayedDuration}</span>
              </div>
              <div className="flex justify-between gap-4 border-t border-slate-700 pt-4">
                <span className="text-slate-400">Нийт:</span>
                <span className="font-semibold text-emerald-400">₮{priceLabel}</span>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-700/50 bg-slate-900/80 p-6">
              <h4 className="font-semibold text-white">Харилцагчийн мэдээлэл</h4>
              <div className="mt-2 space-y-1 text-sm">
                <p className="text-slate-400">
                  Нэр: <span className="text-white">{formData.customerName}</span>
                </p>
                <p className="text-slate-400">
                  И-мэйл: <span className="text-white">{formData.customerEmail}</span>
                </p>
                <p className="text-slate-400">
                  Утас: <span className="text-white">{formData.customerPhone}</span>
                </p>
                {formData.notes && (
                  <p className="text-slate-400">
                    Тайлбар: <span className="text-white">{formData.notes}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex justify-between gap-4">
        <button
          onClick={goBack}
          disabled={currentStep === 'service'}
          className="flex items-center gap-2 rounded-full border border-slate-700 px-6 py-3 text-slate-300 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Буцах
        </button>

        {currentStep === 'confirm' ? (
          <button
            onClick={handleConfirmBooking}
            disabled={loading || !canProceed}
            className="flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Захиалж байна...' : 'Захиалгыг баталгаажуулах'}
            <CheckCircle className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={goNext}
            disabled={!canProceed}
            className="flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Дараах
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
