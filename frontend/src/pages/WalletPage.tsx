import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CalendarClock,
  CreditCard,
  Download,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { bookingApi } from '../services/api';
import type { Booking } from '../types';

type OverviewStatus = 'paid' | 'pending' | 'cancelled';

interface WalletSummary {
  totalPaid: number;
  successfulOrders: number;
  pendingPayments: number;
  refundRequests: number;
}

interface OverviewRow {
  id: string;
  serviceName: string;
  bookingDateLabel: string;
  amountLabel: string;
  status: OverviewStatus;
  statusLabel: string;
  statusTone: string;
  canOpenDetails: boolean;
  paymentMethodLabel: string;
}

const MN_CURRENCY = new Intl.NumberFormat('mn-MN');

function formatMnt(value: number): string {
  return `₮${MN_CURRENCY.format(Math.max(0, Math.round(value)))}`;
}

function formatBookingDate(booking: Booking): string {
  const source =
    booking.bookingDate instanceof Date
      ? booking.bookingDate
      : booking.bookingDate
        ? new Date(booking.bookingDate)
        : null;

  if (source && !Number.isNaN(source.getTime())) {
    return source.toLocaleDateString('mn-MN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  if (booking.date) return booking.date;
  return '—';
}

function getBookingAmount(booking: Booking): number {
  const rawPrice =
    booking.service?.price ??
    (typeof booking.service === 'object' && booking.service && 'price' in booking.service
      ? (booking.service as { price?: unknown }).price
      : undefined);

  if (typeof rawPrice === 'number') return rawPrice;
  if (typeof rawPrice === 'string') {
    const parsed = Number(rawPrice);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function getStatusMeta(status: Booking['status']): { label: string; tone: string; overview: OverviewStatus } {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Төлөгдсөн',
        tone: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-100',
        overview: 'paid',
      };
    case 'completed':
      return {
        label: 'Дууссан',
        tone: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-100',
        overview: 'paid',
      };
    case 'pending':
      return {
        label: 'Хүлээгдэж байна',
        tone: 'border-amber-400/25 bg-amber-400/10 text-amber-100',
        overview: 'pending',
      };
    case 'cancelled':
      return {
        label: 'Цуцлагдсан',
        tone: 'border-rose-400/25 bg-rose-400/10 text-rose-100',
        overview: 'cancelled',
      };
    default:
      return {
        label: 'Тодорхойгүй',
        tone: 'border-slate-700/80 bg-slate-800/70 text-slate-200',
        overview: 'pending',
      };
  }
}

function normalizeBooking(raw: unknown): Booking | null {
  if (!raw || typeof raw !== 'object') return null;

  const booking = raw as Record<string, unknown>;
  const service = booking.service && typeof booking.service === 'object' ? (booking.service as Record<string, unknown>) : undefined;
  const serviceId = typeof booking.serviceId === 'string' && booking.serviceId.trim() ? booking.serviceId : undefined;
  const derivedServiceId =
    serviceId || (typeof service?.id === 'string' && service.id.trim() ? service.id : undefined);

  if (!derivedServiceId) return null;

  const status = booking.status;
  const allowedStatuses: Booking['status'][] = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!allowedStatuses.includes(status as Booking['status'])) return null;

  const bookingDateValue = booking.bookingDate;
  const bookingDate =
    bookingDateValue instanceof Date
      ? bookingDateValue
      : typeof bookingDateValue === 'string' || typeof bookingDateValue === 'number'
        ? new Date(bookingDateValue)
        : null;

  const normalizedBookingDate =
    bookingDate && !Number.isNaN(bookingDate.getTime()) ? bookingDate : undefined;

  const serviceName =
    (service && typeof service.name === 'string' && service.name.trim() && service.name) ||
    (service && typeof service.title === 'string' && service.title.trim() && service.title) ||
    'Үйлчилгээ';

  return {
    id: typeof booking.id === 'string' ? booking.id : derivedServiceId,
    userId: typeof booking.userId === 'string' ? booking.userId : '',
    serviceId: derivedServiceId,
    businessId: typeof booking.businessId === 'string' ? booking.businessId : undefined,
    bookingDate: normalizedBookingDate,
    date: typeof booking.date === 'string' ? booking.date : undefined,
    time: typeof booking.time === 'string' ? booking.time : undefined,
    customerName: typeof booking.customerName === 'string' ? booking.customerName : undefined,
    customerPhone: typeof booking.customerPhone === 'string' ? booking.customerPhone : undefined,
    customerNotes: typeof booking.customerNotes === 'string' ? booking.customerNotes : undefined,
    notes: typeof booking.notes === 'string' ? booking.notes : undefined,
    status: status as Booking['status'],
    createdAt:
      typeof booking.createdAt === 'string' || booking.createdAt instanceof Date
        ? (booking.createdAt as string | Date)
        : undefined,
    updatedAt:
      typeof booking.updatedAt === 'string' || booking.updatedAt instanceof Date
        ? (booking.updatedAt as string | Date)
        : undefined,
    user: booking.user as Booking['user'],
    service: {
      id: derivedServiceId,
      name: serviceName,
      title: typeof service?.title === 'string' ? service.title : undefined,
      price:
        typeof service?.price === 'number'
          ? service.price
          : typeof service?.price === 'string'
            ? Number(service.price) || 0
            : 0,
      duration:
        typeof service?.duration === 'number'
          ? service.duration
          : typeof service?.duration === 'string'
            ? Number(service.duration) || 0
            : 0,
      category: typeof service?.category === 'string' ? service.category : undefined,
      categoryId: typeof service?.categoryId === 'string' ? service.categoryId : undefined,
      image: typeof service?.image === 'string' ? service.image : undefined,
      thumbnail: typeof service?.thumbnail === 'string' ? service.thumbnail : undefined,
      address: typeof service?.address === 'string' ? service.address : undefined,
      locationId: typeof service?.locationId === 'string' ? service.locationId : undefined,
      businessId: typeof service?.businessId === 'string' ? service.businessId : undefined,
      status: service?.status === 'inactive' ? 'inactive' : 'active',
      isApproved: typeof service?.isApproved === 'boolean' ? service.isApproved : undefined,
      rating: typeof service?.rating === 'number' ? service.rating : undefined,
      reviewsCount: typeof service?.reviewsCount === 'number' ? service.reviewsCount : undefined,
      bookingCount: typeof service?.bookingCount === 'number' ? service.bookingCount : undefined,
    },
  };
}

function buildCsv(rows: OverviewRow[]): string {
  const header = ['Захиалгын ID', 'Үйлчилгээ', 'Төлөв', 'Огноо', 'Дүн', 'Төлбөрийн төрөл'];
  const lines = rows.map((row) =>
    [
      row.id,
      row.serviceName,
      row.statusLabel,
      row.bookingDateLabel,
      row.amountLabel,
      row.paymentMethodLabel,
    ]
      .map((value) => `"${String(value).replace(/"/g, '""')}"`)
      .join(',')
  );

  return [header.map((value) => `"${value}"`).join(','), ...lines].join('\n');
}

function SectionEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionDisabled = false,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-slate-800/90 bg-slate-950/55 px-6 py-10 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.16)]">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          disabled={actionDisabled}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-5 py-3 text-sm font-semibold text-emerald-100 transition hover:border-emerald-400/35 hover:bg-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, index) => (
          <div key={index} className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/70 p-5">
            <div className="h-4 w-24 animate-pulse rounded-full bg-slate-800/80" />
            <div className="mt-4 h-9 w-32 animate-pulse rounded-full bg-slate-800/90" />
            <div className="mt-3 h-3 w-40 animate-pulse rounded-full bg-slate-800/70" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.65fr_0.95fr]">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-5 sm:p-6">
          <div className="h-6 w-48 animate-pulse rounded-full bg-slate-800/90" />
          <div className="mt-2 h-4 w-72 animate-pulse rounded-full bg-slate-800/70" />
          <div className="mt-6 space-y-4">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="h-5 w-2/3 animate-pulse rounded-full bg-slate-800/90" />
                    <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-800/70" />
                    <div className="h-3 w-3/4 animate-pulse rounded-full bg-slate-800/60" />
                  </div>
                  <div className="h-9 w-24 animate-pulse rounded-full bg-slate-800/80" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-5 sm:p-6">
            <div className="h-6 w-40 animate-pulse rounded-full bg-slate-800/90" />
            <div className="mt-4 h-24 animate-pulse rounded-[1.25rem] bg-slate-800/70" />
          </div>
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-5 sm:p-6">
            <div className="h-6 w-48 animate-pulse rounded-full bg-slate-800/90" />
            <div className="mt-4 h-24 animate-pulse rounded-[1.25rem] bg-slate-800/70" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WalletPage() {
  const { user } = useAppContext();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'initial') {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError(null);

      try {
        if (!user) {
          setBookings([]);
          return;
        }

        const result = await bookingApi.fetchUserBookings();
        const normalized = Array.isArray(result)
          ? result.map(normalizeBooking).filter((item): item is Booking => Boolean(item))
          : [];

        setBookings(normalized);
      } catch {
        setBookings([]);
        setError('Төлбөрийн мэдээлэл ачааллах үед алдаа гарлаа.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    void loadBookings('initial');
  }, [loadBookings]);

  const filteredBookings = useMemo(
    () =>
      bookings.filter((booking) => {
        const status = booking.status;
        return status === 'confirmed' || status === 'completed' || status === 'pending' || status === 'cancelled';
      }),
    [bookings]
  );

  const summary = useMemo<WalletSummary>(() => {
    const paidBookings = filteredBookings.filter(
      (booking) => booking.status === 'confirmed' || booking.status === 'completed'
    );
    const pendingBookings = filteredBookings.filter((booking) => booking.status === 'pending');
    const cancelledBookings = filteredBookings.filter((booking) => booking.status === 'cancelled');

    return {
      totalPaid: paidBookings.reduce((sum, booking) => sum + getBookingAmount(booking), 0),
      successfulOrders: paidBookings.length,
      pendingPayments: pendingBookings.length,
      refundRequests: cancelledBookings.length,
    };
  }, [filteredBookings]);

  const rows = useMemo<OverviewRow[]>(() => {
    return filteredBookings
      .map((booking) => {
        const meta = getStatusMeta(booking.status);
        const amount = getBookingAmount(booking);
        const serviceName = booking.service?.name || booking.service?.title || 'Үйлчилгээ';
        const bookingDateLabel = formatBookingDate(booking);
        const isPaid = meta.overview === 'paid';

        return {
          id: booking.id,
          serviceName,
          bookingDateLabel,
          amountLabel: isPaid || meta.overview === 'pending' ? formatMnt(amount) : '—',
          status: meta.overview,
          statusLabel: meta.label,
          statusTone: meta.tone,
          canOpenDetails: true,
          paymentMethodLabel:
            meta.overview === 'paid'
              ? 'Захиалгын төлбөр'
              : meta.overview === 'pending'
                ? 'Хүлээгдэж буй төлбөр'
                : 'Цуцлагдсан захиалга',
        };
      })
      .sort((a, b) => b.bookingDateLabel.localeCompare(a.bookingDateLabel));
  }, [filteredBookings]);

  const recentRows = useMemo(() => rows.slice(0, 4), [rows]);

  const hasAnyPaymentData =
    summary.totalPaid > 0 ||
    summary.successfulOrders > 0 ||
    summary.pendingPayments > 0 ||
    summary.refundRequests > 0;

  const downloadHistory = useCallback(() => {
    if (!rows.length) return;

    const csv = buildCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'telfresh-payment-history.csv';
    anchor.click();
    window.URL.revokeObjectURL(url);
  }, [rows]);

  const handleOpenBookings = useCallback(() => {
    navigate('/bookings');
  }, [navigate]);

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="space-y-6 sm:space-y-8">
        <div className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/20 shadow-[0_24px_70px_rgba(2,6,23,0.45)]">
          <div className="border-b border-slate-800/80 bg-white/5 px-5 py-4 backdrop-blur-xl sm:px-6 sm:py-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Төлбөрийн тойм
                </div>

                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Төлбөрийн тойм</h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
                  Таны захиалга, төлбөрийн төлөв болон буцаан олголтын мэдээллийг нэг дороос хянах боломжтой.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300">
                    <Wallet className="h-3.5 w-3.5 text-emerald-300" />
                    Жинхэнэ wallet balance холбогдоогүй
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300">
                    <CalendarClock className="h-3.5 w-3.5 text-emerald-300" />
                    Захиалгын өгөгдөл дээр суурилсан
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300">
                    <ShieldAlert className="h-3.5 w-3.5 text-emerald-300" />
                    Fake карт, fake үлдэгдэл харагдахгүй
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadBookings('refresh')}
                  disabled={refreshing}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700/60 bg-slate-950/40 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {refreshing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  Шинэчлэх
                </button>

                <button
                  type="button"
                  onClick={downloadHistory}
                  disabled={!rows.length}
                  title={!rows.length ? 'Экспортлох мэдээлэл алга байна' : undefined}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700/60 bg-slate-950/40 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  Төлбөрийн түүх татах
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 border-b border-slate-800/80 px-5 py-5 sm:px-6 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Нийт төлсөн дүн',
                value: formatMnt(summary.totalPaid),
                hint: 'Баталгаажсан болон дууссан захиалгууд',
                icon: Banknote,
                tone: 'emerald',
              },
              {
                label: 'Амжилттай захиалга',
                value: MN_CURRENCY.format(summary.successfulOrders),
                hint: 'confirmed / completed төлөв',
                icon: Wallet,
                tone: 'cyan',
              },
              {
                label: 'Хүлээгдэж буй төлбөр',
                value: MN_CURRENCY.format(summary.pendingPayments),
                hint: 'Төлбөр хүлээгдэж буй захиалга',
                icon: AlertCircle,
                tone: 'amber',
              },
              {
                label: 'Буцаан олголтын бүртгэл',
                value: MN_CURRENCY.format(summary.refundRequests),
                hint: 'Цуцлагдсан захиалга дээр үндэслэв',
                icon: ShieldAlert,
                tone: 'rose',
              },
            ].map((card) => {
              const Icon = card.icon;
              const toneClass =
                card.tone === 'emerald'
                  ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'
                  : card.tone === 'cyan'
                    ? 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300'
                    : card.tone === 'amber'
                      ? 'border-amber-400/20 bg-amber-400/10 text-amber-300'
                      : 'border-rose-400/20 bg-rose-400/10 text-rose-300';

              return (
                <div
                  key={card.label}
                  className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/70 p-5 shadow-[0_10px_35px_rgba(2,6,23,0.22)] backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-400">{card.label}</p>
                      <p className="mt-2 text-2xl font-semibold tracking-tight text-white">{card.value}</p>
                      <p className="mt-2 text-xs leading-5 text-slate-500">{card.hint}</p>
                    </div>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${toneClass}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <SectionEmptyState
            icon={AlertCircle}
            title="Төлбөрийн мэдээлэл ачааллах үед алдаа гарлаа."
            description={error}
            actionLabel="Дахин оролдох"
            onAction={() => void loadBookings('initial')}
          />
        ) : !user ? (
          <SectionEmptyState
            icon={CreditCard}
            title="Нэвтэрсэн хэрэглэгчийн төлбөрийн мэдээлэл олдсонгүй."
            description="Төлбөрийн тоймыг харахын тулд нэвтэрнэ үү. Fake wallet balance, fake cards, fake refund history харуулахгүй."
            actionLabel="Нэвтрэх"
            onAction={() => navigate('/login')}
          />
        ) : !hasAnyPaymentData ? (
          <SectionEmptyState
            icon={CreditCard}
            title="Одоогоор төлбөрийн мэдээлэл алга."
            description="Захиалга хийсний дараа төлбөрийн мэдээлэл энд харагдана. Хадгалсан картууд болон үлдэгдэл харуулахгүй."
            actionLabel="Захиалгууд руу очих"
            onAction={handleOpenBookings}
          />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1.65fr_0.95fr]">
            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-5 shadow-[0_20px_55px_rgba(2,6,23,0.34)] backdrop-blur-xl sm:p-6">
              <div className="flex flex-col gap-2 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-white">Төлбөрийн түүх</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Захиалга бүрийн төлөв, дүн, огноо болон гүйлгээний төрлийг харуулна.
                  </p>
                </div>

                <div className="text-sm text-slate-400">{MN_CURRENCY.format(rows.length)} бичлэг</div>
              </div>

              <div className="mt-6 space-y-4">
                {recentRows.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/60 p-5 transition hover:border-slate-700/80 hover:bg-slate-900/80"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-lg font-semibold text-white">{row.serviceName}</p>
                          <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${row.statusTone}`}>
                            {row.statusLabel}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="h-4 w-4" />
                            {row.bookingDateLabel}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <CreditCard className="h-4 w-4" />
                            {row.paymentMethodLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-start gap-3 sm:flex-col sm:items-end">
                        <p className="text-lg font-semibold text-white">{row.amountLabel}</p>
                        <button
                          type="button"
                          onClick={handleOpenBookings}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-950/50 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-900/80"
                        >
                          Дэлгэрэнгүй
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {!rows.length ? (
                <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-800/80 bg-slate-950/50 p-6 text-center text-sm text-slate-400">
                  Одоогоор төлбөрийн хөдөлгөөн илрээгүй байна.
                </div>
              ) : null}
            </div>

            <div className="space-y-6">
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-5 shadow-[0_20px_55px_rgba(2,6,23,0.34)] backdrop-blur-xl sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-emerald-300">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Хадгалсан картууд</h3>
                    <p className="text-sm text-slate-400">Төлбөрийн систем холбогдоогүй тул карт хадгалахгүй.</p>
                  </div>
                </div>

                <div className="mt-5 rounded-[1.5rem] border border-dashed border-slate-800/80 bg-slate-900/50 p-5">
                  <p className="text-sm font-medium text-white">Хадгалсан карт одоогоор байхгүй.</p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Төлбөрийн provider холбогдсоны дараа зөвхөн masked card мэдээлэл энд харагдана.
                  </p>

                  <button
                    type="button"
                    disabled
                    title="Төлбөрийн систем холбогдоогүй байна"
                    className="mt-5 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-400 opacity-70"
                  >
                    <CreditCard className="h-4 w-4" />
                    Карт нэмэх
                  </button>
                </div>
              </div>

              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-5 shadow-[0_20px_55px_rgba(2,6,23,0.34)] backdrop-blur-xl sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-amber-300">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Буцаан олголт</h3>
                    <p className="text-sm text-slate-400">Тусдаа refund model/API холбогдоогүй.</p>
                  </div>
                </div>

                <div className="mt-5 rounded-[1.5rem] border border-dashed border-slate-800/80 bg-slate-900/50 p-5">
                  <p className="text-sm font-medium text-white">Буцаан олголтын хүсэлт одоогоор байхгүй.</p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Цуцлагдсан захиалга байгаа ч тусдаа буцаан олголтын бүртгэл API-гаар ирэх хүртэл энд fake түүх
                    харуулахгүй.
                  </p>
                </div>
              </div>

              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-5 shadow-[0_20px_55px_rgba(2,6,23,0.34)] backdrop-blur-xl sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-cyan-300">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Төлбөрийн логик</h3>
                    <p className="text-sm text-slate-400">Бодит системийн тайлбар.</p>
                  </div>
                </div>

                <ul className="mt-5 space-y-3 text-sm leading-6 text-slate-300">
                  <li className="flex gap-3">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Одоогийн үлдэгдэл харуулахгүй — wallet model байхгүй.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Төлбөрийн дүн нь үйлчилгээний үнэ болон захиалгын төлөв дээр үндэслэнэ.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Refresh, download, bookings navigation нь бодитоор ажиллана.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
