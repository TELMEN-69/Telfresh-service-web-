import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { ReactNode } from 'react';
import { formatCurrency, formatInteger, formatPercent } from './reportUtils';

export type ReportMetric = {
  label: string;
  value: number;
  delta?: number | null;
  hint: string;
  icon: ReactNode;
  tone: 'emerald' | 'amber' | 'cyan' | 'violet';
  isCurrency?: boolean;
};

type MetricCardProps = {
  metric: ReportMetric;
};

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

type FilterBarProps = {
  activeRange: string;
  rangeOptions: Array<{ key: string; label: string }>;
  customFrom: string;
  customTo: string;
  onRangeChange: (value: string) => void;
  onCustomFromChange: (value: string) => void;
  onCustomToChange: (value: string) => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
};

const toneClasses: Record<ReportMetric['tone'], { card: string; icon: string; ring: string }> = {
  emerald: {
    card: 'border-emerald-500/20 bg-emerald-500/10 shadow-emerald-950/20',
    icon: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/20',
    ring: 'from-emerald-500/20 via-emerald-500/10 to-transparent',
  },
  amber: {
    card: 'border-amber-500/20 bg-amber-500/10 shadow-amber-950/20',
    icon: 'text-amber-300 bg-amber-500/15 border-amber-500/20',
    ring: 'from-amber-500/20 via-amber-500/10 to-transparent',
  },
  cyan: {
    card: 'border-cyan-500/20 bg-cyan-500/10 shadow-cyan-950/20',
    icon: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/20',
    ring: 'from-cyan-500/20 via-cyan-500/10 to-transparent',
  },
  violet: {
    card: 'border-violet-500/20 bg-violet-500/10 shadow-violet-950/20',
    icon: 'text-violet-300 bg-violet-500/15 border-violet-500/20',
    ring: 'from-violet-500/20 via-violet-500/10 to-transparent',
  },
};

export function ReportFilterBar({
  activeRange,
  rangeOptions,
  customFrom,
  customTo,
  onRangeChange,
  onCustomFromChange,
  onCustomToChange,
  onRefresh,
  isRefreshing,
}: FilterBarProps) {
  const customEnabled = activeRange === 'custom';

  return (
    <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/85 p-4 shadow-xl shadow-slate-950/20">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">Хугацааны шүүлтүүр</p>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr] xl:grid-cols-[1.2fr_0.8fr_0.8fr_auto]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:col-span-1 xl:col-span-1">
              {rangeOptions.map((option) => {
                const selected = activeRange === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onRangeChange(option.key)}
                    className={[
                      'rounded-2xl border px-3 py-2 text-sm font-medium transition',
                      selected
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 shadow-[0_0_0_1px_rgba(74,222,128,0.2)]'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-white',
                    ].join(' ')}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 lg:col-span-1 xl:col-span-2">
              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-slate-500">Эхлэх өдөр</span>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(event) => onCustomFromChange(event.target.value)}
                  disabled={!customEnabled}
                  className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-slate-500">Дуусах өдөр</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(event) => onCustomToChange(event.target.value)}
                  disabled={!customEnabled}
                  className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={isRefreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
              Шинэчлэх
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReportMetricCard({ metric }: MetricCardProps) {
  const tone = toneClasses[metric.tone];
  const hasDelta = typeof metric.delta === 'number' && Number.isFinite(metric.delta);
  const positive = (metric.delta ?? 0) >= 0;

  return (
    <div
      className={[
        'group relative overflow-hidden rounded-[1.75rem] border p-5 shadow-xl backdrop-blur-xl transition duration-200 hover:-translate-y-1 hover:border-white/10 hover:shadow-2xl',
        tone.card,
      ].join(' ')}
    >
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tone.ring} opacity-60 transition group-hover:opacity-80`}
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${tone.icon}`}>
              {metric.icon}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-300">{metric.label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
                {metric.isCurrency ? formatCurrency(metric.value) : formatInteger(metric.value)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm">
            {hasDelta ? (
              <span
                className={[
                  'inline-flex items-center gap-1 rounded-full border px-3 py-1 font-medium',
                  positive
                    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/20 bg-rose-500/10 text-rose-200',
                ].join(' ')}
              >
                {positive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                {formatPercent(metric.delta ?? 0)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-slate-400">
                <Sparkles className="h-4 w-4" />
                Өмнөх хугацааны өгөгдөл алга
              </span>
            )}
            <span className="text-slate-400">{metric.hint}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-2 text-slate-300">
          <CalendarRange className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export function ReportMetricGrid({ metrics }: { metrics: ReportMetric[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <ReportMetricCard metric={metric} />
      ))}
    </div>
  );
}

export function ReportSectionShell({
  title,
  description,
  action,
  children,
  className = '',
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={[
        'rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20 backdrop-blur-xl sm:p-6',
        className,
      ].join(' ')}
    >
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight text-white">{title}</h3>
          {description ? <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function AnalyticsEmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-slate-800 bg-slate-950/70 px-6 py-10 text-center">
      <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/80 text-slate-300">
        {icon}
      </div>
      <h4 className="text-lg font-semibold text-white">{title}</h4>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-400">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
        >
          <RefreshCw className="h-4 w-4" />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function AnalyticsErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-[1.75rem] border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-100">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-200" />
        <div className="min-w-0">
          <p className="font-semibold text-white">Алдаа гарлаа</p>
          <p className="mt-1 text-red-100/90">{message}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-red-300/20 bg-red-400/10 px-4 py-2 font-medium text-red-100 transition hover:bg-red-400/20"
          >
            <RefreshCw className="h-4 w-4" />
            Дахин оролдох
          </button>
        </div>
      </div>
    </div>
  );
}
