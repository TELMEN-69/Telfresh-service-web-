import {
  ArrowDown,
  BarChart3,
  Building2,
  ClipboardList,
  Factory,
  LineChart,
  Loader2,
  Medal,
  RefreshCw,
  Star,
  TrendingUp,
  Users,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../../services/adminApi';
import type { AdminDashboardResponse } from '../../../types';
import { useAppContext } from '../../../context/AppContext';
import {
  AnalyticsEmptyState,
  AnalyticsErrorState,
  ReportFilterBar,
  ReportMetric,
  ReportMetricGrid,
  ReportSectionShell,
} from './AnalyticsReportCards';
import {
  REPORT_RANGES,
  ReportRangeKey,
  buildRangeQuery,
  formatCurrency,
  formatInteger,
  getMonthOrDateLabel,
  getReadableDate,
  getChange,
  sumTrendMetric,
} from './reportUtils';

type BookingTrendPoint = AdminDashboardResponse['bookingTrends'][number];
type CategoryPoint = AdminDashboardResponse['topCategories'][number];
type AdPoint = AdminDashboardResponse['advertisementViews'][number];

type ChartPoint = {
  x: number;
  y: number;
};

function buildPath(points: ChartPoint[]) {
  if (!points.length) return '';
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
}

function TrendChart({
  data,
  seriesLabel,
  className = '',
}: {
  data: BookingTrendPoint[];
  seriesLabel: string;
  className?: string;
}) {
  const width = 980;
  const height = 320;
  const padding = { top: 24, right: 24, bottom: 36, left: 48 };

  const maxBookings = Math.max(1, ...data.map((item) => item.bookings));
  const maxRevenue = Math.max(1, ...data.map((item) => item.revenue));

  const points = useMemo(() => {
    return data.map((item, index) => {
      const x =
        padding.left + ((index * (width - padding.left - padding.right)) / Math.max(data.length - 1, 1));
      const bookingsY =
        height -
        padding.bottom -
        (item.bookings / maxBookings) * (height - padding.top - padding.bottom);
      const revenueY =
        height -
        padding.bottom -
        (item.revenue / maxRevenue) * (height - padding.top - padding.bottom);

      return { x, bookingsY, revenueY };
    });
  }, [data, height, maxBookings, maxRevenue, width, padding.bottom, padding.left, padding.right, padding.top]);

  const bookingsPath = buildPath(points.map((point) => ({ x: point.x, y: point.bookingsY })));
  const revenuePath = buildPath(points.map((point) => ({ x: point.x, y: point.revenueY })));

  if (!data.length) {
    return (
      <AnalyticsEmptyState
        icon={<LineChart className="h-7 w-7" />}
        title="Захиалгын өгөгдөл алга"
        description="Сонгосон хугацаанд захиалгын trend бүртгэгдээгүй байна."
      />
    );
  }

  return (
    <div className={`overflow-hidden rounded-[1.75rem] border border-slate-800 bg-slate-950/70 p-4 ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">{seriesLabel}</p>
          <p className="mt-1 text-xs text-slate-400">Өдөр/сар бүрийн захиалга ба орлогын хөдөлгөөн</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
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

      <svg viewBox={`0 0 ${width} ${height}`} className="h-[280px] w-full">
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

        {[1, 2, 3, 4].map((index) => {
          const y = padding.top + ((height - padding.top - padding.bottom) / 4) * index;
          return (
            <line
              key={index}
              x1={padding.left}
              y1={y}
              x2={width - padding.right}
              y2={y}
              stroke="#334155"
              strokeDasharray="4 6"
            />
          );
        })}

        <polyline
          fill="url(#bookingsFill)"
          stroke="none"
          points={
            points.map((point) => `${point.x},${point.bookingsY}`).join(' ') +
            ` ${width - padding.right},${height - padding.bottom} ${padding.left},${height - padding.bottom}`
          }
          opacity="0.7"
        />
        <polyline
          fill="url(#revenueFill)"
          stroke="none"
          points={
            points.map((point) => `${point.x},${point.revenueY}`).join(' ') +
            ` ${width - padding.right},${height - padding.bottom} ${padding.left},${height - padding.bottom}`
          }
          opacity="0.7"
        />

        <path d={bookingsPath} fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
        <path d={revenuePath} fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />

        {points.map((point, index) => (
          <g key={`${data[index].date}-${index}`}>
            <circle cx={point.x} cy={point.bookingsY} r="5" fill="#34d399" />
            <circle cx={point.x} cy={point.revenueY} r="5" fill="#f59e0b" />
          </g>
        ))}

        {data.map((item, index) => (
          <text
            key={item.date}
            x={points[index]?.x ?? padding.left}
            y={height - padding.bottom + 22}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="12"
          >
            {getMonthOrDateLabel(item.date)}
          </text>
        ))}
      </svg>
    </div>
  );
}

function BarChart({
  data,
  label,
  className = '',
}: {
  data: AdPoint[];
  label: string;
  className?: string;
}) {
  if (!data.length) {
    return (
      <AnalyticsEmptyState
        icon={<BarChart3 className="h-7 w-7" />}
        title="Зар сурталчилгааны үзэлт алга"
        description="Зар сурталчилгаа бүртгэгдсэний дараа үзэлтийн статистик энд харагдана."
      />
    );
  }

  const max = Math.max(1, ...data.map((item) => item.viewsCount));

  return (
    <div className={`rounded-[1.75rem] border border-slate-800 bg-slate-950/70 p-4 ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">{label}</p>
          <p className="mt-1 text-xs text-slate-400">Хамгийн өндөр үзэлттэй зарууд</p>
        </div>
        <div className="text-xs text-slate-400">Үзэлтээр эрэмбэлсэн</div>
      </div>

      <div className="space-y-3">
        {data.map((item) => {
          const percent = Math.max(6, Math.round((item.viewsCount / max) * 100));
          return (
            <div key={item.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {item.status} · Шинэчлэгдсэн {getReadableDate(item.updatedAt)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold text-amber-200">{formatInteger(item.viewsCount)}</p>
                  <p className="text-xs text-slate-500">үзэлт</p>
                </div>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400" style={{ width: `${percent}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CategoryRankList({
  data,
}: {
  data: CategoryPoint[];
}) {
  if (!data.length) {
    return (
      <AnalyticsEmptyState
        icon={<Medal className="h-7 w-7" />}
        title="Топ ангиллын мэдээлэл алга"
        description="Ангилал бүртгэлтэй болмогц гүйцэтгэлийн жагсаалт энд гарна."
      />
    );
  }

  const maxBookings = Math.max(1, ...data.map((item) => item.totalBookings));

  return (
    <div className="space-y-3">
      {data.map((item, index) => {
        const fill = Math.max(10, Math.round((item.totalBookings / maxBookings) * 100));

        return (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 transition hover:border-emerald-500/20 hover:bg-slate-900/90"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-xs text-slate-300">
                    {index + 1}
                  </span>
                  <h4 className="truncate font-semibold text-white">{item.name}</h4>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-slate-400 sm:grid-cols-4">
                  <span>Үйлчилгээ {formatInteger(item.serviceCount)}</span>
                  <span>Сэтгэгдэл {formatInteger(item.totalReviews)}</span>
                  <span>Захиалга {formatInteger(item.totalBookings)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 text-amber-300" />
                    {item.averageRating.toFixed(1)}★
                  </span>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-white">{item.averageRating.toFixed(1)}★</p>
                <p className="text-xs text-slate-500">Дундаж үнэлгээ</p>
              </div>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" style={{ width: `${fill}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-[150px] animate-pulse rounded-[1.75rem] border border-slate-800 bg-slate-900/70" />
      ))}
    </div>
  );
}

export default function ReportsDashboard() {
  useAppContext();
  const [reports, setReports] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [range, setRange] = useState<ReportRangeKey>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [refreshNonce, setRefreshNonce] = useState(0);

  const rangeOptions = useMemo(
    () => REPORT_RANGES.map((item) => ({ key: item.key, label: item.label })),
    []
  );

  const loadReports = async () => {
    const query = buildRangeQuery(range, customFrom, customTo);
    if (range === 'custom' && !query) {
      setReports(null);
      setError('Өөрийн хугацааг зөв сонгоно уу.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = await adminApi.fetchReports(query ?? undefined);
      setReports(payload);
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : 'Тайлан мэдээлэл ачаалах үед алдаа гарлаа.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, customFrom, customTo, refreshNonce]);

  const bookingTrend = reports?.bookingTrends ?? [];
  const advertisementViews = reports?.advertisementViews ?? [];
  const topCategories = reports?.topCategories ?? [];
  const serviceRatings = reports?.servicePlaceRatings ?? [];

  const trendTotals = sumTrendMetric(bookingTrend);
  const averageBookingValue = reports?.cards.totalBookings
    ? reports.bookingTrends.reduce((sum, item) => sum + item.revenue, 0) / Math.max(1, reports.cards.totalBookings)
    : 0;

  const mostActiveCategory = topCategories[0];
  const topRatedBusiness = [...serviceRatings].sort((a, b) => b.averageRating - a.averageRating)[0];

  const currentPeriodBookings = trendTotals.bookings;
  const currentPeriodRevenue = trendTotals.revenue;
  const midPoint = Math.max(1, Math.floor(bookingTrend.length / 2));
  const previousTrend = bookingTrend.slice(0, midPoint);
  const currentTrend = bookingTrend.slice(midPoint);
  const currentBookingSum = currentTrend.reduce((sum, item) => sum + item.bookings, 0);
  const previousBookingSum = previousTrend.reduce((sum, item) => sum + item.bookings, 0);
  const currentRevenueSum = currentTrend.reduce((sum, item) => sum + item.revenue, 0);
  const previousRevenueSum = previousTrend.reduce((sum, item) => sum + item.revenue, 0);

  const metrics: ReportMetric[] = [
    {
      label: 'Нийт хэрэглэгчид',
      value: reports?.cards.totalUsers ?? 0,
      delta: null,
      hint: 'Систем бүртгэлтэй хэрэглэгчдийн нийт тоо',
      icon: <Users className="h-5 w-5" />,
      tone: 'emerald',
    },
    {
      label: 'Нийт захиалгууд',
      value: reports?.cards.totalBookings ?? 0,
      delta: getChange(currentBookingSum, previousBookingSum),
      hint: 'Сонгосон хугацааны захиалгын өсөлт',
      icon: <ClipboardList className="h-5 w-5" />,
      tone: 'amber',
    },
    {
      label: 'Орлого',
      value: currentPeriodRevenue,
      delta: getChange(currentRevenueSum, previousRevenueSum),
      hint: 'Сонгосон хугацааны нийт орлого',
      icon: <TrendingUp className="h-5 w-5" />,
      tone: 'cyan',
      isCurrency: true,
    },
    {
      label: 'Идэвхтэй бизнес',
      value:
        (reports?.cards as { activeBusinesses?: number; totalBusinesses?: number } | undefined)
          ?.activeBusinesses ??
        reports?.cards.totalBusinesses ??
        0,
      delta: null,
      hint: 'Сүүлийн үеийн идэвхтэй бизнесийн үзүүлэлт',
      icon: <Building2 className="h-5 w-5" />,
      tone: 'violet',
    },
  ];

  const reload = () => setRefreshNonce((prev) => prev + 1);

  const renderAdditionalAnalytics = () => (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-emerald-300">
            <ArrowDown className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Дундаж захиалгын үнэ</p>
            <p className="text-xs text-slate-400">Одоогийн хугацааны борлуулалтын дундаж</p>
          </div>
        </div>
        <p className="mt-4 text-3xl font-semibold text-white">
          {currentPeriodBookings > 0 ? formatCurrency(averageBookingValue) : '—'}
        </p>
        <p className="mt-2 text-sm text-slate-400">
          {currentPeriodBookings > 0 ? 'Захиалгын тоонд тулгуурласан бодит дундаж' : 'Хангалттай өгөгдөл алга'}
        </p>
      </div>

      <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-3 text-cyan-300">
            <Factory className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Хамгийн идэвхтэй ангилал</p>
            <p className="text-xs text-slate-400">Захиалгаар тооцсон тэргүүлэгч ангилал</p>
          </div>
        </div>
        {mostActiveCategory ? (
          <>
            <p className="mt-4 text-2xl font-semibold text-white">{mostActiveCategory.name}</p>
            <p className="mt-2 text-sm text-slate-400">
              {formatInteger(mostActiveCategory.totalBookings)} захиалга · {formatInteger(mostActiveCategory.serviceCount)} үйлчилгээ
            </p>
          </>
        ) : (
          <AnalyticsEmptyState
            icon={<Factory className="h-7 w-7" />}
            title="Ангиллын өгөгдөл алга"
            description="Ангиллын статистик хараахан бүртгэгдээгүй байна."
          />
        )}
      </div>

      <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3 text-amber-300">
            <Medal className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Хамгийн өндөр үнэлгээтэй бизнес</p>
            <p className="text-xs text-slate-400">Дундаж rating-гаар эрэмбэлсэн</p>
          </div>
        </div>
        {topRatedBusiness ? (
          <>
            <p className="mt-4 text-2xl font-semibold text-white">{topRatedBusiness.name}</p>
            <p className="mt-2 text-sm text-slate-400">
              {topRatedBusiness.averageRating.toFixed(1)}★ · {formatInteger(topRatedBusiness.reviewCount)} сэтгэгдэл
            </p>
          </>
        ) : (
          <AnalyticsEmptyState
            icon={<Medal className="h-7 w-7" />}
            title="Бизнесийн рейтингийн өгөгдөл алга"
            description="Үнэлгээтэй үйлчилгээний мэдээлэл ирсний дараа энд гарна."
          />
        )}
      </div>

      <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-violet-500/20 bg-violet-500/10 p-3 text-violet-300">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Шинээр бүртгэгдсэн хэрэглэгчид</p>
            <p className="text-xs text-slate-400">Backend дээр тусдаа цэгцтэй өгөгдөл шаардлагатай</p>
          </div>
        </div>
        <AnalyticsEmptyState
          icon={<Users className="h-7 w-7" />}
          title="Өгөгдөл бэлэн биш"
          description="Энэ хэсэгт шинэ хэрэглэгчийн тайланг харуулах backend endpoint одоогоор байхгүй."
        />
      </div>

      <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-3 text-slate-300">
            <Factory className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Шинээр бүртгэгдсэн бизнесүүд</p>
            <p className="text-xs text-slate-400">Одоогийн response-д тусдаа талбар байхгүй</p>
          </div>
        </div>
        <AnalyticsEmptyState
          icon={<Factory className="h-7 w-7" />}
          title="Өгөгдөл бэлэн биш"
          description="Шинэ бизнесийн бүртгэл тусдаа analytics өгөгдлөөр ирэх үед энд харуулна."
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">Тайлан статистик</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Системийн гол үзүүлэлтүүд
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
              Системийн гол үзүүлэлт, орлого, захиалга, ангиллын гүйцэтгэлийг нэг дороос хянах боломжтой.
            </p>
          </div>

          <div className="inline-flex items-center gap-3 rounded-full border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm text-slate-300">
            {loading ? <Loader2 className="h-4 w-4 animate-spin text-emerald-400" /> : <RefreshCw className="h-4 w-4 text-emerald-400" />}
            {loading ? 'Ачаалж байна...' : 'Мэдээлэл бэлэн'}
          </div>
        </div>

        {error ? <div className="mt-5"><AnalyticsErrorState message={error} onRetry={reload} /></div> : null}
      </div>

      <ReportFilterBar
        activeRange={range}
        rangeOptions={rangeOptions}
        customFrom={customFrom}
        customTo={customTo}
        onRangeChange={setRange}
        onCustomFromChange={setCustomFrom}
        onCustomToChange={setCustomTo}
        onRefresh={reload}
        isRefreshing={loading}
      />

      {loading && !reports ? (
        <SummarySkeleton />
      ) : (
        <>
          <ReportMetricGrid metrics={metrics} />

          <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
            <ReportSectionShell
              title="Захиалгын чиг хандлага"
              description="Сонгосон хугацааны захиалгын тоо, орлогын өсөлтийг chart болон table хэлбэрээр харуулна."
              action={
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  {formatInteger(currentPeriodBookings)} захиалга
                </div>
              }
            >
              <TrendChart data={bookingTrend} seriesLabel="Захиалгын trend" />
              <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-slate-800 bg-slate-950/70">
                <table className="w-full min-w-[640px]">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="p-4 text-left text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Огноо</th>
                      <th className="p-4 text-left text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Захиалгууд</th>
                      <th className="p-4 text-left text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Орлого</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookingTrend.length ? (
                      bookingTrend.map((entry) => (
                        <tr key={entry.date} className="border-b border-slate-800/60 last:border-b-0">
                          <td className="p-4 text-sm text-white">{getMonthOrDateLabel(entry.date)}</td>
                          <td className="p-4 text-sm text-slate-300">{formatInteger(entry.bookings)}</td>
                          <td className="p-4 text-sm text-slate-300">{formatCurrency(entry.revenue)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="p-6">
                          <AnalyticsEmptyState
                            icon={<LineChart className="h-7 w-7" />}
                            title="Захиалгын өгөгдөл алга"
                            description="Сонгосон хугацаанд харуулах trend өгөгдөл алга байна."
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </ReportSectionShell>

            <div className="space-y-6">
              <ReportSectionShell
                title="Зар сурталчилгааны үзэлт"
                description="Хамгийн их үзэгдсэн заруудын байрлал, үзэлтийн хэмжээг харуулна."
              >
                <BarChart data={advertisementViews} label="Үзэлтийн дараалал" />
              </ReportSectionShell>

              <ReportSectionShell
                title="Шилдэг ангиллууд"
                description="Үйлчилгээ, сэтгэгдэл, захиалга, үнэлгээний нийлбэр үзүүлэлт."
              >
                <CategoryRankList data={topCategories} />
              </ReportSectionShell>
            </div>
          </div>

          <ReportSectionShell
            title="Нэмэлт аналитик"
            description="Одоогийн backend өгөгдөл дээр үндэслэн гаргаж болох нэмэлт KPI болон дутуу өгөгдлийн empty state."
          >
            {renderAdditionalAnalytics()}
          </ReportSectionShell>
        </>
      )}
    </div>
  );
}
