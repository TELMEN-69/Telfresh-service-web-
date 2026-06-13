import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  Building2,
  CalendarRange,
  ClipboardList,
  LineChart,
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import api from '../services/api';

interface AnalyticsOverview {
  totalUsers: number;
  totalBookings: number;
  revenue: number;
  activeBusinesses: number;
}

interface BookingTrendPoint {
  date: string;
  bookings: number;
  revenue: number;
}

type StatCardTone = 'emerald' | 'amber' | 'cyan' | 'violet';

type StatCardProps = {
  title: string;
  helper: string;
  value: number;
  icon: ReactNode;
  tone: StatCardTone;
  isCurrency?: boolean;
};

type ChartPoint = {
  x: number;
  bookingsY: number;
  revenueY: number;
};

const currencyFormatter = new Intl.NumberFormat('mn-MN', {
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('mn-MN', {
  maximumFractionDigits: 0,
});

function formatCurrency(value: number) {
  return `₮${currencyFormatter.format(Math.round(value || 0))}`;
}

function formatMonthLabel(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    return `${match[1].slice(2)}/${match[2]}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('mn-MN', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function buildLinePath(points: { x: number; y: number }[]) {
  if (!points.length) return '';
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
}

function StatCard({ title, helper, value, icon, tone, isCurrency }: StatCardProps) {
  const toneStyles: Record<StatCardTone, { ring: string; icon: string; glow: string }> = {
    emerald: {
      ring: 'border-emerald-500/20 bg-emerald-500/10',
      icon: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/20',
      glow: 'from-emerald-500/20 via-emerald-500/8 to-transparent',
    },
    amber: {
      ring: 'border-amber-500/20 bg-amber-500/10',
      icon: 'text-amber-300 bg-amber-500/15 border-amber-500/20',
      glow: 'from-amber-500/20 via-amber-500/8 to-transparent',
    },
    cyan: {
      ring: 'border-cyan-500/20 bg-cyan-500/10',
      icon: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/20',
      glow: 'from-cyan-500/20 via-cyan-500/8 to-transparent',
    },
    violet: {
      ring: 'border-violet-500/20 bg-violet-500/10',
      icon: 'text-violet-300 bg-violet-500/15 border-violet-500/20',
      glow: 'from-violet-500/20 via-violet-500/8 to-transparent',
    },
  };

  const styles = toneStyles[tone];

  return (
    <div className="group relative overflow-hidden rounded-[1.75rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20 transition duration-200 hover:-translate-y-1 hover:border-white/10 hover:shadow-2xl">
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${styles.glow} opacity-70 transition group-hover:opacity-90`}
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${styles.icon}`}>
              {icon}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium tracking-normal text-slate-300">{title}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
                {isCurrency ? formatCurrency(value) : numberFormatter.format(Math.round(value || 0))}
              </p>
            </div>
          </div>

          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{helper}</p>
        </div>

        <div className={`rounded-2xl border ${styles.ring} p-3 text-slate-300`}>
          <Activity className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-[210px] animate-pulse rounded-[2rem] border border-slate-800/80 bg-slate-950/80" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[162px] animate-pulse rounded-[1.75rem] border border-slate-800/80 bg-slate-950/80"
          />
        ))}
      </div>
      <div className="h-[480px] animate-pulse rounded-[2rem] border border-slate-800/80 bg-slate-950/80" />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-slate-800/80 bg-slate-950/70 px-6 py-10 text-center">
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/90 text-slate-300">
        <LineChart className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-semibold text-white">Одоогоор харуулах аналитик мэдээлэл алга.</h3>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
        Захиалга болон орлогын мэдээлэл бүртгэгдсэний дараа энд харагдана.
      </p>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-[1.75rem] border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-100">
      <div className="flex items-start gap-3">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-red-200" />
        <div className="min-w-0">
          <p className="font-semibold text-white">Аналитик мэдээлэл ачааллах үед алдаа гарлаа.</p>
          <p className="mt-1 text-red-100/90">{message}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-red-300/20 bg-red-400/10 px-4 py-2 font-medium text-red-100 transition hover:bg-red-400/20"
          >
            <RefreshCw className="h-4 w-4" />
            Дахин шинэчлэх
          </button>
        </div>
      </div>
    </div>
  );
}

function PremiumTrendChart({
  data,
}: {
  data: BookingTrendPoint[];
}) {
  const chartWidth = 960;
  const chartHeight = 340;
  const padding = { top: 24, right: 24, bottom: 36, left: 48 };

  const bookingsMax = Math.max(1, ...data.map((item) => item.bookings));
  const revenueMax = Math.max(1, ...data.map((item) => item.revenue));

  const points = useMemo<ChartPoint[]>(() => {
    return data.map((item, index) => {
      const x =
        padding.left +
        (index * (chartWidth - padding.left - padding.right)) / Math.max(data.length - 1, 1);

      const bookingsY =
        chartHeight -
        padding.bottom -
        (item.bookings / bookingsMax) * (chartHeight - padding.top - padding.bottom);

      const revenueY =
        chartHeight -
        padding.bottom -
        (item.revenue / revenueMax) * (chartHeight - padding.top - padding.bottom);

      return { x, bookingsY, revenueY };
    });
  }, [data, bookingsMax, revenueMax, padding.bottom, padding.left, padding.right, padding.top]);

  if (!data.length) {
    return <EmptyState />;
  }

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-slate-800/90 bg-slate-950/90 p-4 shadow-xl shadow-slate-950/20 sm:p-5">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">Захиалгын чиг хандлага</p>
          <p className="mt-1 text-sm text-slate-400">
            Сүүлийн 12 сарын хугацаанд захиалгын тоо болон орлогын өсөлтийг харуулна.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Захиалга
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Орлого
          </span>
        </div>
      </div>

      <div className="relative h-[260px] w-full overflow-hidden rounded-[1.5rem] border border-slate-800/80 bg-slate-950/80 p-3 sm:h-[340px] sm:p-4">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          preserveAspectRatio="none"
          className="h-full w-full"
          role="img"
          aria-label="Захиалга ба орлогын чиг хандлагын график"
        >
          <defs>
            <linearGradient id="bookingsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3, 4].map((index) => {
            const y = padding.top + ((chartHeight - padding.top - padding.bottom) / 4) * index;
            return (
              <line
                key={index}
                x1={padding.left}
                y1={y}
                x2={chartWidth - padding.right}
                y2={y}
                stroke="#334155"
                strokeDasharray="4 5"
                strokeOpacity="0.8"
              />
            );
          })}

          <line
            x1={padding.left}
            y1={padding.top}
            x2={padding.left}
            y2={chartHeight - padding.bottom}
            stroke="#475569"
            strokeOpacity="0.7"
          />
          <line
            x1={padding.left}
            y1={chartHeight - padding.bottom}
            x2={chartWidth - padding.right}
            y2={chartHeight - padding.bottom}
            stroke="#475569"
            strokeOpacity="0.7"
          />

          <polyline
            fill="url(#bookingsFill)"
            stroke="none"
            points={
              points.map((point) => `${point.x},${point.bookingsY}`).join(' ') +
              ` ${chartWidth - padding.right},${chartHeight - padding.bottom} ${padding.left},${chartHeight - padding.bottom}`
            }
            opacity="0.75"
          />
          <polyline
            fill="url(#revenueFill)"
            stroke="none"
            points={
              points.map((point) => `${point.x},${point.revenueY}`).join(' ') +
              ` ${chartWidth - padding.right},${chartHeight - padding.bottom} ${padding.left},${chartHeight - padding.bottom}`
            }
            opacity="0.75"
          />

          <path d={buildLinePath(points.map((point) => ({ x: point.x, y: point.bookingsY })))} fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
          <path d={buildLinePath(points.map((point) => ({ x: point.x, y: point.revenueY })))} fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />

          {points.map((point, index) => {
            const item = data[index];
            return (
              <g key={item.date}>
                <circle cx={point.x} cy={point.bookingsY} r="5" fill="#34d399" />
                <circle cx={point.x} cy={point.revenueY} r="5" fill="#f59e0b" />
                <title>
                  {formatMonthLabel(item.date)} · Захиалга: {numberFormatter.format(item.bookings)} · Орлого:{' '}
                  {formatCurrency(item.revenue)}
                </title>
              </g>
            );
          })}

          {data.map((item, index) => (
            <text
              key={item.date}
              x={points[index]?.x ?? padding.left}
              y={chartHeight - padding.bottom + 22}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="12"
            >
              {formatMonthLabel(item.date)}
            </text>
          ))}

          <text x={padding.left} y={18} fill="#cbd5e1" fontSize="12">
            Захиалгын мащтаб
          </text>
          <text x={chartWidth - padding.right - 140} y={18} fill="#cbd5e1" fontSize="12">
            Орлогын мащтаб
          </text>
        </svg>
      </div>
    </div>
  );
}

export default function AnalyticsDashboard() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [bookingTrends, setBookingTrends] = useState<BookingTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const [overviewResp, trendsResp] = await Promise.all([
        api.get<{ success: boolean; data: AnalyticsOverview }>('/analytics/dashboard'),
        api.get<{ success: boolean; data: BookingTrendPoint[] }>('/analytics/bookings?days=365'),
      ]);

      setOverview(overviewResp.data.data);
      setBookingTrends(Array.isArray(trendsResp.data.data) ? trendsResp.data.data : []);
    } catch (err: unknown) {
      const fallbackMessage = 'Сервертэй холбогдох үед алдаа гарлаа.';
      if (err instanceof Error) {
        setError(err.message || fallbackMessage);
      } else {
        setError(fallbackMessage);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  const statCards = useMemo(
    () => [
      {
        title: 'Нийт хэрэглэгчид',
        helper: 'Бүртгэлтэй хэрэглэгч',
        value: overview?.totalUsers ?? 0,
        icon: <Users className="h-5 w-5" />,
        tone: 'emerald' as const,
      },
      {
        title: 'Нийт захиалгууд',
        helper: 'Нийт хийгдсэн захиалга',
        value: overview?.totalBookings ?? 0,
        icon: <ClipboardList className="h-5 w-5" />,
        tone: 'amber' as const,
      },
      {
        title: 'Орлого',
        helper: 'Нийт бүртгэгдсэн орлого',
        value: overview?.revenue ?? 0,
        icon: <TrendingUp className="h-5 w-5" />,
        tone: 'cyan' as const,
        isCurrency: true,
      },
      {
        title: 'Идэвхтэй бизнес',
        helper: 'Идэвхтэй үйлчилгээ эрхлэгч',
        value: overview?.activeBusinesses ?? 0,
        icon: <Building2 className="h-5 w-5" />,
        tone: 'violet' as const,
      },
    ],
    [overview]
  );

  const hasLoadedContent = Boolean(overview) || bookingTrends.length > 0;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-4 text-white sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6">
        <section className="relative overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl sm:p-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-12 top-[-20px] h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="absolute left-16 top-10 h-32 w-32 rounded-full bg-cyan-500/10 blur-3xl" />
          </div>

          <div className="relative flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.38em] text-slate-500">
                Аналитик самбар
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Захиалга ба орлогын тойм
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
                Хэрэглэгч, захиалга болон орлогын өсөлтийн чиг хандлагыг нэг дороос хянах үзүүлэлт.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 xl:justify-end">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/90 bg-slate-900/80 px-4 py-3 text-sm text-slate-300 shadow-lg shadow-slate-950/20">
                {loading || refreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                ) : (
                  <CalendarRange className="h-4 w-4 text-emerald-400" />
                )}
                <span>{loading || refreshing ? 'Аналитик шинэчлэгдэж байна...' : 'Сүүлийн 365 хоног'}</span>
              </div>

              <button
                type="button"
                onClick={() => void loadAnalytics(true)}
                disabled={loading || refreshing}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw className={loading || refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                {loading || refreshing ? 'Шинэчилж байна...' : 'Шинэчлэх'}
              </button>
            </div>
          </div>

          {error ? <div className="relative mt-5"><ErrorState message={error} onRetry={() => void loadAnalytics(true)} /></div> : null}
        </section>

        {loading && !hasLoadedContent ? (
          <AnalyticsSkeleton />
        ) : (
          <>
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {statCards.map((card) => (
                <StatCard key={card.title} {...card} />
              ))}
            </section>

            <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20 backdrop-blur-xl sm:p-6">
              <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <h2 className="text-2xl font-semibold tracking-tight text-white">Захиалгын чиг хандлага</h2>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400">
                    Сүүлийн 12 сарын хугацаанд захиалгын тоо болон орлогын өсөлтийг харуулна.
                  </p>
                </div>

                <div className="inline-flex items-center gap-3 rounded-full border border-slate-800/90 bg-slate-900/80 px-4 py-2 text-sm text-slate-300">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    Захиалга
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Орлого
                  </span>
                </div>
              </div>

              <PremiumTrendChart data={bookingTrends} />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
