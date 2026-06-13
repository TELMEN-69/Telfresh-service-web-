import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownWideNarrow,
  CalendarDays,
  Download,
  Filter,
  Search,
  TrendingUp,
  Wallet,
  Clock3,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../context/AppContext';
import { Booking, ServiceSummary } from '../types';
import { useBusinessServiceBookings } from '../hooks/useBusinessServiceBookings';

type PaymentStatusFilter = 'all' | Booking['status'];

function formatDateTime(booking: Booking): string {
  if (booking.bookingDate) {
    const raw = booking.bookingDate instanceof Date ? booking.bookingDate : new Date(booking.bookingDate);
    if (!Number.isNaN(raw.getTime())) {
      return `${raw.toLocaleDateString()} • ${raw.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    }
  }

  const date = booking.date ?? '';
  const time = booking.time ?? '';
  if (date || time) return `${date}${date && time ? ' • ' : ''}${time}`;

  return '—';
}

function getBusinessBookingDate(booking: Booking): Date | null {
  if (booking.bookingDate) {
    const raw = booking.bookingDate instanceof Date ? booking.bookingDate : new Date(booking.bookingDate);
    return Number.isNaN(raw.getTime()) ? null : raw;
  }

  if (booking.date && booking.time) {
    const raw = new Date(`${booking.date}T${booking.time}`);
    return Number.isNaN(raw.getTime()) ? null : raw;
  }

  return null;
}

function getPaymentLabel(status: Booking['status']): string {
  switch (status) {
    case 'confirmed':
      return 'Төлбөр баталгаажсан';
    case 'completed':
      return 'Орлого бүртгэгдсэн';
    case 'pending':
      return 'Хүлээгдэж байна';
    case 'cancelled':
      return 'Цуцлагдсан';
    default:
      return status;
  }
}

function getPaymentTone(status: Booking['status']): string {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25';
    case 'pending':
      return 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25';
    case 'cancelled':
      return 'bg-red-500/15 text-red-300 border-red-500/25';
    default:
      return 'bg-slate-500/15 text-slate-300 border-slate-500/25';
  }
}

function resolveServicePrice(service?: ServiceSummary | { price?: number | string } | null): number {
  if (!service) return 0;
  const raw = service.price;
  if (typeof raw === 'number') return raw;
  const parsed = Number.parseFloat(String(raw));
  return Number.isFinite(parsed) ? parsed : 0;
}

export default function BusinessPaymentsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { currentBusiness } = useAppContext();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>('all');

  const businessServices = useMemo(() => currentBusiness?.services ?? [], [currentBusiness?.services]);
  const serviceMap = useMemo(() => {
    return new Map(businessServices.map((service) => [service.id, service]));
  }, [businessServices]);

  const bookingsState = useBusinessServiceBookings(businessServices, Boolean(currentBusiness?.id));

  const paymentRows = useMemo(() => {
    const businessId = currentBusiness?.id;
    return bookingsState.bookings
      .filter((booking) => {
        if (!businessId) return false;
        return booking.businessId === businessId || serviceMap.has(booking.serviceId);
      })
      .map((booking) => {
        const service = serviceMap.get(booking.serviceId);
        const amount = resolveServicePrice(service ?? booking.service ?? null);

        return {
          booking,
          serviceName: service?.name || service?.title || booking.service?.name || 'Үйлчилгээ',
          customerName: booking.customerName || booking.user?.name || 'Хэрэглэгч',
          amount,
          amountLabel: `₮${amount.toLocaleString()}`,
          dateLabel: formatDateTime(booking),
          statusLabel: getPaymentLabel(booking.status),
          statusTone: getPaymentTone(booking.status),
          bookingDate: getBusinessBookingDate(booking)?.getTime() ?? 0,
        };
      })
      .sort((a, b) => b.bookingDate - a.bookingDate);
  }, [bookingsState.bookings, currentBusiness?.id, serviceMap]);

  const filteredRows = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();

    return paymentRows.filter((row) => {
      const matchesQuery =
        !lowerQuery ||
        row.serviceName.toLowerCase().includes(lowerQuery) ||
        row.customerName.toLowerCase().includes(lowerQuery) ||
        row.amountLabel.toLowerCase().includes(lowerQuery) ||
        row.statusLabel.toLowerCase().includes(lowerQuery);

      const matchesStatus = statusFilter === 'all' ? true : row.booking.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [paymentRows, query, statusFilter]);

  const totals = useMemo(() => {
    const paid = paymentRows.filter((row) => row.booking.status === 'confirmed' || row.booking.status === 'completed');
    const pending = paymentRows.filter((row) => row.booking.status === 'pending');
    const cancelled = paymentRows.filter((row) => row.booking.status === 'cancelled');

    const paidRevenue = paid.reduce((sum, row) => sum + row.amount, 0);
    const pendingRevenue = pending.reduce((sum, row) => sum + row.amount, 0);

    return {
      paidRevenue,
      pendingRevenue,
      paidCount: paid.length,
      pendingCount: pending.length,
      cancelledCount: cancelled.length,
      totalCount: paymentRows.length,
    };
  }, [paymentRows]);

  const recentPaidRows = useMemo(() => {
    return paymentRows
      .filter((row) => row.booking.status === 'confirmed' || row.booking.status === 'completed')
      .slice(0, 3);
  }, [paymentRows]);

  const exportSummary = () => {
    if (filteredRows.length === 0) return;

    const header = ['Date', 'Service', 'Customer', 'Status', 'Amount'];
    const lines = filteredRows.map((row) => {
      const bookingDate = getBusinessBookingDate(row.booking)?.toISOString() ?? '';
      return [
        bookingDate,
        row.serviceName,
        row.customerName,
        row.statusLabel,
        String(row.amount),
      ].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',');
    });

    const csv = [header.map((value) => `"${value}"`).join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `business-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const hasBusiness = Boolean(currentBusiness?.id);
  const hasData = paymentRows.length > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold text-white">{t('businessPayments.title')}</h1>
          <p className="mt-2 max-w-2xl text-slate-400">{t('businessPayments.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="rounded-full border border-slate-700/60 bg-slate-950/40 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/40"
            onClick={() => navigate('/business/sales')}
          >
            {t('businessPayments.backToSales')}
          </button>

          <button
            type="button"
            className="rounded-full border border-slate-700/60 bg-slate-950/40 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/40 disabled:opacity-50"
            onClick={exportSummary}
            disabled={!hasData || filteredRows.length === 0}
          >
            <Download className="mr-2 inline-block h-4 w-4 -translate-y-px" />
            Экспорт
          </button>
        </div>
      </div>

      <div className="mt-8 rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        {!hasBusiness ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
            <Wallet className="h-14 w-14 text-fuchsia-400/90" />
            <h2 className="mt-4 text-xl font-semibold text-white">Эхлээд бизнесээ үүсгэнэ үү</h2>
            <p className="mt-2 max-w-lg text-sm text-slate-500">
              Төлбөрийн самбар нь таны бизнесийн захиалга, орлого, хүлээгдэж буй гүйлгээ дээр ажилладаг.
            </p>
            <button
              type="button"
              className="mt-6 rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/50"
              onClick={() => navigate('/business/create')}
            >
              Бизнес үүсгэх
            </button>
          </div>
        ) : bookingsState.loading && paymentRows.length === 0 ? (
          <div className="flex min-h-[320px] items-center justify-center text-slate-400">
            <div className="animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60 px-6 py-4">
              Төлбөрийн мэдээлэл ачаалж байна...
            </div>
          </div>
        ) : bookingsState.error ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
            <TrendingUp className="h-14 w-14 text-rose-300/90" />
            <h2 className="mt-4 text-xl font-semibold text-white">Төлбөрийн мэдээлэл татаж чадсангүй</h2>
            <p className="mt-2 max-w-lg text-sm text-slate-500">{bookingsState.error}</p>
            <button
              type="button"
              className="mt-6 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              onClick={() => void bookingsState.refetch()}
            >
              Дахин оролдох
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: 'Нийт орлого',
                  value: `₮${totals.paidRevenue.toLocaleString()}`,
                  hint: `${totals.paidCount} баталгаажсан төлбөр`,
                  icon: Wallet,
                },
                {
                  label: 'Хүлээгдэж буй',
                  value: `₮${totals.pendingRevenue.toLocaleString()}`,
                  hint: `${totals.pendingCount} захиалга`,
                  icon: Clock3,
                },
                {
                  label: 'Цуцлагдсан',
                  value: totals.cancelledCount.toString(),
                  hint: 'Цуцлагдсан захиалга',
                  icon: TrendingUp,
                },
                {
                  label: 'Нийт гүйлгээ',
                  value: totals.totalCount.toString(),
                  hint: 'Бүх төлбөрийн мөр',
                  icon: CalendarDays,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4">
                    <div className="flex items-start gap-3">
                      <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-slate-400">{item.label}</p>
                        <p className="mt-1 text-2xl font-semibold text-white">{item.value}</p>
                        <p className="mt-1 text-xs text-slate-500">{item.hint}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 rounded-full border border-slate-700/50 bg-slate-900/50 px-4 py-3">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('businessPayments.searchPlaceholder')}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className={`rounded-full border px-4 py-3 text-sm font-semibold transition ${
                    statusFilter === 'all'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-slate-700/60 bg-slate-900/50 text-slate-200 hover:bg-slate-800/50'
                  }`}
                  onClick={() => setStatusFilter('all')}
                >
                  <ArrowDownWideNarrow className="mr-2 inline-block h-4 w-4 -translate-y-px" />
                  Бүгд
                </button>

                {(['confirmed', 'completed', 'pending', 'cancelled'] as Booking['status'][]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`rounded-full border px-4 py-3 text-sm font-semibold transition ${
                      statusFilter === status
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                        : 'border-slate-700/60 bg-slate-900/50 text-slate-200 hover:bg-slate-800/50'
                    }`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {getPaymentLabel(status)}
                  </button>
                ))}

                <button
                  type="button"
                  className="rounded-full border border-slate-700/60 bg-slate-900/50 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/50"
                  onClick={() => {
                    setQuery('');
                    setStatusFilter('all');
                  }}
                >
                  <Filter className="mr-2 inline-block h-4 w-4 -translate-y-px" />
                  {t('businessPayments.filters')}
                </button>

                <button
                  type="button"
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
                  onClick={() => void bookingsState.refetch()}
                >
                  Шинэчлэх
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
              <div className="space-y-4">
                {filteredRows.length > 0 ? (
                  filteredRows.map((row) => (
                    <div
                      key={row.booking.id}
                      className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-5"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-lg font-semibold text-white">{row.serviceName}</p>
                          <p className="mt-1 text-sm text-slate-400">{row.customerName}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-4 w-4" />
                              {row.dateLabel}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Wallet className="h-4 w-4" />
                              {row.amountLabel}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-start gap-3 sm:items-end">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${row.statusTone}`}
                          >
                            {row.statusLabel}
                          </span>
                          <p className="text-lg font-semibold text-white">{row.amountLabel}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-8 text-center">
                    <TrendingUp className="h-14 w-14 text-fuchsia-400/90" />
                    <h2 className="mt-4 text-xl font-semibold text-white">
                      {paymentRows.length === 0 ? 'Одоогоор төлбөрийн өгөгдөл алга' : t('businessPayments.noResultsFound')}
                    </h2>
                    <p className="mt-2 max-w-md text-sm text-slate-500">
                      {paymentRows.length === 0
                        ? 'Бизнесийн үйлчилгээ дээр захиалга үүсэхэд орлого, төлбөр энд харагдана.'
                        : t('businessPayments.noResultsHint')}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/50"
                        onClick={() => {
                          setQuery('');
                          setStatusFilter('all');
                        }}
                      >
                        Шүүлтүүр цэвэрлэх
                      </button>
                      <button
                        type="button"
                        className="rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                        onClick={() => void bookingsState.refetch()}
                      >
                        Дахин ачаалах
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Сүүлийн төлбөрүүд</p>
                    <h2 className="mt-2 text-xl font-semibold text-white">Хамгийн сүүлд орсон орлого</h2>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {recentPaidRows.length > 0 ? (
                    recentPaidRows.map((row) => (
                      <div key={row.booking.id} className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4">
                        <p className="font-semibold text-white">{row.serviceName}</p>
                        <p className="mt-1 text-sm text-slate-400">{row.customerName}</p>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <span className="text-sm text-slate-500">{row.dateLabel}</span>
                          <span className="font-semibold text-emerald-300">{row.amountLabel}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">Одоогоор баталгаажсан төлбөр алга.</p>
                  )}
                </div>

                <div className="mt-6 rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4">
                  <p className="text-sm text-slate-400">Тайлбар</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Энэ хуудас нь бизнесийн үйлчилгээний booking өгөгдлөөс орлого, хүлээгдэж буй дүн, төлөвийг тооцоолдог.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
