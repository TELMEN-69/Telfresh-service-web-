import type { AdminDashboardResponse } from '../../../types';

export type ReportRangeKey = 'today' | '7d' | '30d' | 'month' | 'custom';

export type ReportRange = {
  key: ReportRangeKey;
  label: string;
  days: number;
};

export type ReportQuery = {
  days: number;
  from?: string;
  to?: string;
};

export type ReportData = AdminDashboardResponse;

export const REPORT_RANGES: ReportRange[] = [
  { key: 'today', label: 'Өнөөдөр', days: 1 },
  { key: '7d', label: '7 хоног', days: 7 },
  { key: '30d', label: '30 хоног', days: 30 },
  { key: 'month', label: 'Энэ сар', days: 31 },
  { key: 'custom', label: 'Custom range', days: 30 },
];

export function buildRangeQuery(range: ReportRangeKey, from: string, to: string): ReportQuery | null {
  if (range === 'today') return { days: 1 };
  if (range === '7d') return { days: 7 };
  if (range === '30d') return { days: 30 };
  if (range === 'month') return { days: 31 };

  if (!from || !to) return null;

  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return null;

  const oneDay = 24 * 60 * 60 * 1000;
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / oneDay) + 1);
  return { days, from, to };
}

export function formatInteger(value: number): string {
  return new Intl.NumberFormat('mn-MN', { maximumFractionDigits: 0 }).format(Math.round(value || 0));
}

export function formatCurrency(value: number): string {
  return `₮${formatInteger(value)}`;
}

export function formatPercent(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

export function getMonthOrDateLabel(value: string): string {
  const monthMatch = value.match(/^(\d{4})-(\d{2})$/);
  if (monthMatch) {
    return `${monthMatch[1].slice(2)}/${monthMatch[2]}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('mn-MN', { month: 'short', day: 'numeric' }).format(date);
}

export function getReadableDate(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('mn-MN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function sumTrendMetric<T extends { bookings: number; revenue: number }>(items: T[]): {
  bookings: number;
  revenue: number;
} {
  return items.reduce(
    (acc, item) => ({
      bookings: acc.bookings + (item.bookings || 0),
      revenue: acc.revenue + (item.revenue || 0),
    }),
    { bookings: 0, revenue: 0 }
  );
}

export function getChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

export function takePeriod<T>(items: T[], size: number): { current: T[]; previous: T[] } {
  const safeSize = Math.max(1, Math.min(size, items.length));
  const current = items.slice(-safeSize);
  const previous = items.slice(Math.max(0, items.length - safeSize * 2), items.length - safeSize);
  return { current, previous };
}
