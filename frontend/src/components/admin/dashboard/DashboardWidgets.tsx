import {
  Activity,
  AlertCircle,
  BarChart3,
  Building2,
  Clock3,
  RefreshCw,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { AdminDashboardResponse } from '../../../types';
import {
  formatCompactNumber,
  formatDashboardDateTime,
  getActivityLabel,
  getActivityTone,
  getTopActivity,
  getTopRatedServicePlace,
  sortServiceRatings,
} from './dashboardUtils';

type Tone = 'emerald' | 'cyan' | 'amber' | 'violet' | 'slate';

const toneClassMap: Record<Tone, { ring: string; icon: string; badge: string; progress: string; glow: string }> = {
  emerald: {
    ring: 'border-emerald-400/20 bg-emerald-500/10',
    icon: 'border-emerald-400/20 bg-emerald-500/15 text-emerald-200',
    badge: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200',
    progress: 'bg-emerald-400',
    glow: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
  },
  cyan: {
    ring: 'border-cyan-400/20 bg-cyan-500/10',
    icon: 'border-cyan-400/20 bg-cyan-500/15 text-cyan-200',
    badge: 'border-cyan-400/20 bg-cyan-500/10 text-cyan-200',
    progress: 'bg-cyan-400',
    glow: 'from-cyan-500/15 via-cyan-500/5 to-transparent',
  },
  amber: {
    ring: 'border-amber-400/20 bg-amber-500/10',
    icon: 'border-amber-400/20 bg-amber-500/15 text-amber-200',
    badge: 'border-amber-400/20 bg-amber-500/10 text-amber-200',
    progress: 'bg-amber-400',
    glow: 'from-amber-500/15 via-amber-500/5 to-transparent',
  },
  violet: {
    ring: 'border-violet-400/20 bg-violet-500/10',
    icon: 'border-violet-400/20 bg-violet-500/15 text-violet-200',
    badge: 'border-violet-400/20 bg-violet-500/10 text-violet-200',
    progress: 'bg-violet-400',
    glow: 'from-violet-500/15 via-violet-500/5 to-transparent',
  },
  slate: {
    ring: 'border-slate-700 bg-slate-900/70',
    icon: 'border-slate-700 bg-slate-900/90 text-slate-200',
    badge: 'border-slate-700 bg-slate-900/80 text-slate-200',
    progress: 'bg-slate-500',
    glow: 'from-slate-500/10 via-slate-500/5 to-transparent',
  },
};

type DashboardHeaderProps = {
  title: string;
  description: string;
  lastUpdated?: string | Date | null;
  isRefreshing?: boolean;
  onRefresh: () => void;
};

export function DashboardHeader({
  title,
  description,
  lastUpdated,
  isRefreshing = false,
  onRefresh,
}: DashboardHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl sm:p-7">
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-teal-500/10 opacity-90"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -right-8 top-4 h-24 w-24 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-0 left-10 h-20 w-20 rounded-full bg-teal-400/10 blur-3xl" aria-hidden="true" />

      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-emerald-300/80">Хянах самбар</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-400">{description}</p>
          <p className="mt-4 text-sm text-slate-500">
            Сүүлд шинэчилсэн: <span className="text-slate-300">{lastUpdated ? formatDashboardDateTime(lastUpdated) : '—'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-emerald-400/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={isRefreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
          Шинэчлэх
        </button>
      </div>
    </div>
  );
}

type StatCardProps = {
  label: string;
  value: number;
  description: string;
  icon: ReactNode;
  tone: Tone;
};

export function StatCard({ label, value, description, icon, tone }: StatCardProps) {
  const toneClasses = toneClassMap[tone];

  return (
    <div className="group relative overflow-hidden rounded-[1.75rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/15 transition duration-200 hover:-translate-y-1 hover:border-white/10 hover:shadow-2xl">
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${toneClasses.glow} opacity-70 transition group-hover:opacity-100`}
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${toneClasses.icon}`}>
              {icon}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-300">{label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
                {formatCompactNumber(value)}
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-400">{description}</p>
        </div>

        <div className={`rounded-2xl border px-3 py-2 ${toneClasses.badge}`}>
          <Sparkles className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

type DashboardEmptyStateProps = {
  title: string;
  description: string;
  icon?: ReactNode;
};

export function DashboardEmptyState({
  title,
  description,
  icon = <AlertCircle className="h-6 w-6" />,
}: DashboardEmptyStateProps) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-slate-800 bg-slate-950/70 px-6 py-10 text-center">
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/90 text-slate-300">
        {icon}
      </div>
      <h4 className="text-lg font-semibold text-white">{title}</h4>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">{description}</p>
    </div>
  );
}

type DashboardSkeletonProps = {
  statCards?: number;
};

export function DashboardSkeleton({ statCards = 4 }: DashboardSkeletonProps) {
  return (
    <div className="space-y-6">
      <div className="h-[180px] animate-pulse rounded-[2rem] border border-slate-800 bg-slate-900/70" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: statCards }).map((_, index) => (
          <div key={index} className="h-[164px] animate-pulse rounded-[1.75rem] border border-slate-800 bg-slate-900/70" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-[440px] animate-pulse rounded-[2rem] border border-slate-800 bg-slate-900/70" />
        <div className="h-[440px] animate-pulse rounded-[2rem] border border-slate-800 bg-slate-900/70" />
      </div>
    </div>
  );
}

type ActivitySectionProps = {
  activities: AdminDashboardResponse['userActivityByAction'];
};

export function ActivitySection({ activities }: ActivitySectionProps) {
  const maxCount = Math.max(1, ...activities.map((item) => item.count));

  return (
    <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Хэрэглэгчийн идэвх</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Хэрэглэгчдийн систем дээр хийсэн гол үйлдлүүд</h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-300">
          <BarChart3 className="h-4 w-4 text-emerald-300" />
          {formatCompactNumber(activities.length)} төрөл
        </div>
      </div>

      <div className="mt-5">
        {activities.length ? (
          <div className="space-y-3">
            {activities.map((entry, index) => {
              const tone = getActivityTone(entry.action);
              const label = getActivityLabel(entry.action);
              const classes = toneClassMap[tone];
              const percent = maxCount > 0 ? Math.max(8, Math.round((entry.count / maxCount) * 100)) : 0;

              return (
                <div key={entry.action} className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4 transition hover:border-emerald-400/20 hover:bg-slate-900/90">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${classes.icon}`}>
                      <Activity className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-white">{label}</p>
                          <p className="mt-1 text-xs text-slate-500">Үйлдлийн эрчмийг графикаар харуулж байна</p>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className={`inline-flex rounded-full border px-3 py-1 text-sm font-semibold ${classes.badge}`}>
                            {formatCompactNumber(entry.count)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${classes.progress}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                        <span>Эрэмбэ #{index + 1}</span>
                        <span>{percent}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <DashboardEmptyState
            icon={<Activity className="h-6 w-6" />}
            title="Одоогоор хэрэглэгчийн идэвхийн мэдээлэл алга."
            description="Систем дээрх үйлдлийн өгөгдөл ирмэгц энд Монгол тайлбартайгаар харагдана."
          />
        )}
      </div>
    </div>
  );
}

type RatingSectionProps = {
  ratings: AdminDashboardResponse['servicePlaceRatings'];
};

export function RatingSection({ ratings }: RatingSectionProps) {
  const sorted = sortServiceRatings(ratings);
  const topRated = getTopRatedServicePlace(ratings);

  return (
    <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Үйлчилгээний газрын рейтинг</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
            Хэрэглэгчийн үнэлгээ болон идэвхийн үзүүлэлтээр эрэмбэлсэн жагсаалт
          </h2>
          {topRated ? (
            <p className="mt-2 text-sm text-slate-400">
              Одоогийн тэргүүлэгч: <span className="text-slate-200">{topRated.name}</span> · {topRated.averageRating.toFixed(1)}★
            </p>
          ) : null}
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-300">
          <Building2 className="h-4 w-4 text-emerald-300" />
          Топ {Math.min(sorted.length, 8)}
        </div>
      </div>

      <div className="mt-5 max-h-[560px] space-y-3 overflow-y-auto pr-1">
        {sorted.length ? (
          sorted.slice(0, 8).map((entry, index) => {
            const isHighRating = entry.averageRating >= 4;
            const statusTone: Tone = entry.status === 'active' ? 'emerald' : entry.status === 'flagged' ? 'amber' : 'slate';
            const toneClasses = toneClassMap[statusTone];

            return (
              <div key={entry.id} className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4 transition hover:border-emerald-400/20 hover:bg-slate-900/90">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-xs text-slate-300">
                        {index + 1}
                      </span>
                      <h4 className="truncate font-semibold text-white">{entry.name}</h4>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {formatCompactNumber(entry.serviceCount)} үйлчилгээ · {formatCompactNumber(entry.reviewCount)} сэтгэгдэл · {formatCompactNumber(entry.bookingCount)} захиалга
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${toneClasses.badge}`}>
                        {entry.status === 'active' ? 'Идэвхтэй' : entry.status === 'flagged' ? 'Анхааралтай' : 'Идэвхгүй'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-xs text-slate-400">
                        <Clock3 className="h-3.5 w-3.5" />
                        Эрэмбэлэгдсэн жагсаалт
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div
                      className={[
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold',
                        isHighRating
                          ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200'
                          : 'border-slate-700 bg-slate-950/80 text-slate-300',
                      ].join(' ')}
                    >
                      <Star className="h-4 w-4 fill-current" />
                      {entry.averageRating.toFixed(1)}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">Дундаж үнэлгээ</p>
                  </div>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${isHighRating ? 'bg-emerald-400' : 'bg-slate-500'}`}
                    style={{ width: `${Math.max(8, Math.round((entry.averageRating / 5) * 100))}%` }}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <DashboardEmptyState
            icon={<Star className="h-6 w-6" />}
            title="Одоогоор рейтингийн мэдээлэл алга."
            description="Үйлчилгээний газар бүртгэлтэй болмогц үнэлгээ, сэтгэгдэл, захиалгын жагсаалт энд харагдана."
          />
        )}
      </div>
    </div>
  );
}

type InsightCardProps = {
  label: string;
  value: string;
  helperText: string;
  tone: Tone;
  icon: ReactNode;
};

function InsightCard({ label, value, helperText, tone, icon }: InsightCardProps) {
  const toneClasses = toneClassMap[tone];

  return (
    <div className="rounded-[1.5rem] border border-slate-800/90 bg-slate-950/80 p-4 shadow-lg shadow-slate-950/15">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-300">{label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-white">{value}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">{helperText}</p>
        </div>
        <div className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${toneClasses.icon}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

type InsightsSectionProps = {
  dashboard: AdminDashboardResponse;
};

export function InsightsSection({ dashboard }: InsightsSectionProps) {
  const topActivity = getTopActivity(dashboard.userActivityByAction);
  const topRated = getTopRatedServicePlace(dashboard.servicePlaceRatings);
  const hasRecentUsersData = false;

  return (
    <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Системийн товч мэдээлэл</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Автомат тооцоолсон жижиг analytics</h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-300">
          <TrendingUp className="h-4 w-4 text-emerald-300" />
          {formatCompactNumber(dashboard.cards.totalActivities)} нийт үйлдэл
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <InsightCard
          label="Хамгийн идэвхтэй үйлдэл"
          value={topActivity ? getActivityLabel(topActivity.action) : '—'}
          helperText={topActivity ? `${formatCompactNumber(topActivity.count)} үйлдэл бүртгэгдсэн` : 'Өгөгдөл алга'}
          tone={topActivity ? getActivityTone(topActivity.action) : 'slate'}
          icon={<Activity className="h-5 w-5" />}
        />

        <InsightCard
          label="Хамгийн өндөр үнэлгээтэй үйлчилгээний газар"
          value={topRated ? topRated.name : '—'}
          helperText={
            topRated
              ? `${topRated.averageRating.toFixed(1)}★ · ${formatCompactNumber(topRated.reviewCount)} сэтгэгдэл`
              : 'Өгөгдөл алга'
          }
          tone={topRated && topRated.averageRating >= 4 ? 'emerald' : 'slate'}
          icon={<Star className="h-5 w-5" />}
        />

        <InsightCard
          label="Шинэ хэрэглэгчийн тоо"
          value="—"
          helperText={hasRecentUsersData ? 'Өгөгдөл боловсруулагдсан' : 'Энэ мэдээлэл одоогоор API дээр байхгүй'}
          tone="slate"
          icon={<Users className="h-5 w-5" />}
        />

        <InsightCard
          label="Идэвхгүй хэрэглэгчийн тоо"
          value={formatCompactNumber(dashboard.cards.inactiveUsers)}
          helperText="Системд байгаа идэвхгүй төлөвтэй хэрэглэгчид"
          tone="amber"
          icon={<Users className="h-5 w-5" />}
        />
      </div>
    </div>
  );
}
