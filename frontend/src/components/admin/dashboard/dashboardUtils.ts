import type { AdminDashboardResponse } from '../../../types';

export const activityLabelMap: Record<string, string> = {
  view_service: 'Үйлчилгээ үзсэн',
  review: 'Сэтгэгдэл үлдээсэн',
  book: 'Захиалга хийсэн',
  favorite: 'Дуртайд нэмсэн',
  search: 'Хайлт хийсэн',
  login: 'Системд нэвтэрсэн',
};

export const activityToneMap: Record<string, 'emerald' | 'cyan' | 'amber' | 'violet' | 'slate'> = {
  view_service: 'emerald',
  review: 'cyan',
  book: 'amber',
  favorite: 'violet',
  search: 'slate',
  login: 'emerald',
};

export function getActivityLabel(action: string): string {
  return activityLabelMap[action] ?? action;
}

export function getActivityTone(action: string): 'emerald' | 'cyan' | 'amber' | 'violet' | 'slate' {
  return activityToneMap[action] ?? 'slate';
}

export function formatCompactNumber(value?: number): string {
  return new Intl.NumberFormat('mn-MN', { maximumFractionDigits: 0 }).format(Math.max(0, Math.round(value || 0)));
}

export function formatDashboardDateTime(value?: string | Date): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('mn-MN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getDashboardErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const message = error.message.trim().toLowerCase();

    if (message.includes('request failed') || message.includes('network')) {
      return 'Хянах самбарын мэдээлэл ачааллах үед алдаа гарлаа.';
    }

    return error.message;
  }

  return 'Хянах самбарын мэдээлэл ачааллах үед алдаа гарлаа.';
}

export function sortServiceRatings(
  ratings: AdminDashboardResponse['servicePlaceRatings']
): AdminDashboardResponse['servicePlaceRatings'] {
  return [...ratings].sort((a, b) => {
    if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
    if (b.reviewCount !== a.reviewCount) return b.reviewCount - a.reviewCount;
    if (b.bookingCount !== a.bookingCount) return b.bookingCount - a.bookingCount;
    return a.name.localeCompare(b.name);
  });
}

export function getTopActivity(
  activities: AdminDashboardResponse['userActivityByAction']
): { action: string; count: number } | null {
  if (!activities.length) return null;

  return [...activities].sort((a, b) => b.count - a.count)[0] ?? null;
}

export function getTopRatedServicePlace(
  ratings: AdminDashboardResponse['servicePlaceRatings']
): AdminDashboardResponse['servicePlaceRatings'][number] | null {
  if (!ratings.length) return null;

  return sortServiceRatings(ratings)[0] ?? null;
}
