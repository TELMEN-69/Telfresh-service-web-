import { ReactNode } from 'react';
import { ChevronRight, LucideIcon } from 'lucide-react';

type Tone = 'emerald' | 'slate' | 'rose' | 'amber';

interface SectionCardProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  actionTitle?: string;
  children?: ReactNode;
  className?: string;
}

interface StatCardProps {
  title: string;
  value: string;
  helper: string;
  icon: LucideIcon;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  empty?: boolean;
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  actionTitle?: string;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

interface SkeletonPanelProps {
  lines?: number;
}

interface QuickActionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
  disabledReason?: string;
  tone?: Tone;
}

function toneStyles(tone: Tone): string {
  switch (tone) {
    case 'emerald':
      return 'border-emerald-500/15 bg-emerald-500/10 text-emerald-300';
    case 'rose':
      return 'border-rose-500/15 bg-rose-500/10 text-rose-300';
    case 'amber':
      return 'border-amber-500/15 bg-amber-500/10 text-amber-300';
    case 'slate':
    default:
      return 'border-slate-700/60 bg-slate-900/80 text-slate-300';
  }
}

export function SectionCard({
  title,
  subtitle,
  actionLabel,
  onAction,
  actionDisabled,
  actionTitle,
  children,
  className = '',
}: SectionCardProps) {
  return (
    <section
      className={`rounded-[2rem] border border-slate-800/90 bg-[linear-gradient(180deg,rgba(15,23,42,0.9),rgba(2,6,23,0.98))] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.28)] backdrop-blur-xl sm:p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-white">{title}</h2>
          {subtitle ? <p className="mt-2 text-sm leading-6 text-slate-400">{subtitle}</p> : null}
        </div>

        {actionLabel ? (
          <button
            type="button"
            onClick={onAction}
            disabled={actionDisabled || !onAction}
            title={actionTitle}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {actionLabel}
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  );
}

export function StatCard({ title, value, helper, icon: Icon, delta, deltaTone = 'neutral', empty = false }: StatCardProps) {
  const deltaClass =
    deltaTone === 'positive'
      ? 'text-emerald-300'
      : deltaTone === 'negative'
        ? 'text-rose-300'
        : 'text-slate-400';

  return (
    <div className="rounded-[1.5rem] border border-slate-800/80 bg-[linear-gradient(180deg,rgba(15,23,42,0.92),rgba(15,23,42,0.66))] p-4 shadow-[0_18px_40px_rgba(15,23,42,0.2)]">
      <div className="flex items-start gap-3">
        <div className={`rounded-2xl border p-3 ${empty ? 'border-slate-700/70 bg-slate-900/80 text-slate-400' : toneStyles('emerald')}`}>
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold leading-none text-white">{value}</p>
          <p className="mt-2 text-sm leading-6 text-slate-400">{helper}</p>
          {delta ? <p className={`mt-2 text-xs font-medium ${deltaClass}`}>{delta}</p> : null}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionDisabled,
  actionTitle,
  secondaryLabel,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-slate-800/80 bg-slate-950/60 px-5 py-8 text-center">
      <div className="rounded-3xl border border-emerald-500/15 bg-emerald-500/10 p-4 text-emerald-300">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-lg text-sm leading-6 text-slate-400">{description}</p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {actionLabel ? (
          <button
            type="button"
            onClick={onAction}
            disabled={actionDisabled || !onAction}
            title={actionTitle}
            className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {actionLabel}
          </button>
        ) : null}
        {secondaryLabel ? (
          <button
            type="button"
            onClick={onSecondaryAction}
            disabled={!onSecondaryAction}
            className="inline-flex items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/70 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/70 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {secondaryLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function SkeletonPanel({ lines = 3 }: SkeletonPanelProps) {
  return (
    <div className="rounded-[1.75rem] border border-slate-800/80 bg-slate-950/70 p-5">
      <div className="h-4 w-40 animate-pulse rounded-full bg-slate-800/90" />
      <div className="mt-4 h-7 w-3/5 animate-pulse rounded-full bg-slate-800/80" />
      <div className="mt-5 space-y-3">
        {Array.from({ length: lines }).map((_, index) => (
          <div key={index} className="h-16 animate-pulse rounded-3xl bg-slate-900/80" />
        ))}
      </div>
    </div>
  );
}

export function QuickActionCard({
  icon: Icon,
  title,
  description,
  onClick,
  disabled = false,
  disabledReason,
  tone = 'emerald',
}: QuickActionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? disabledReason : undefined}
      className={`group flex w-full items-start gap-4 rounded-[1.6rem] border p-4 text-left transition ${
        disabled
          ? 'cursor-not-allowed border-slate-800/70 bg-slate-900/60 text-slate-500 opacity-70'
          : 'border-slate-800/80 bg-slate-950/80 text-white hover:-translate-y-0.5 hover:border-emerald-500/30 hover:bg-slate-900/90'
      }`}
    >
      <div className={`rounded-2xl border p-3 ${disabled ? 'border-slate-700/70 bg-slate-900/80 text-slate-500' : toneStyles(tone)}`}>
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-white">{title}</p>
        <p className="mt-1 text-sm leading-6 text-slate-400">{description}</p>
      </div>

      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-emerald-300" />
    </button>
  );
}

export function MiniTrendChart({
  points,
  label,
  total,
  totalCaption,
  trendLabel,
  trendTone = 'neutral',
}: {
  points: Array<{ label: string; value: number }>;
  label: string;
  total: string;
  totalCaption: string;
  trendLabel: string;
  trendTone?: 'positive' | 'negative' | 'neutral';
}) {
  const max = Math.max(...points.map((point) => point.value), 0);
  const trendClass =
    trendTone === 'positive'
      ? 'text-emerald-300'
      : trendTone === 'negative'
        ? 'text-rose-300'
        : 'text-slate-400';

  return (
    <div className="rounded-[1.75rem] border border-slate-800/80 bg-[linear-gradient(180deg,rgba(15,23,42,0.82),rgba(2,6,23,0.96))] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">{label}</p>
          <h3 className="mt-2 text-lg font-semibold text-white">{total}</h3>
          <p className="mt-1 text-sm text-slate-400">{totalCaption}</p>
        </div>

        <span className={`rounded-full border border-slate-700/70 bg-slate-900/80 px-3 py-1 text-xs font-medium ${trendClass}`}>
          {trendLabel}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-7 items-end gap-2">
        {points.map((point) => {
          const height = max > 0 ? Math.max(8, (point.value / max) * 100) : 8;
          return (
            <div key={point.label} className="flex flex-col items-center gap-2">
              <div className="flex h-28 w-full items-end rounded-2xl bg-slate-900/60 px-1 py-1">
                <div
                  className="w-full rounded-2xl bg-gradient-to-t from-emerald-500/60 via-emerald-400 to-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.2)]"
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="text-[11px] text-slate-500">{point.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
