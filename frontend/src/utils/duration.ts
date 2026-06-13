export const ONE_MONTH_MINUTES = 30 * 24 * 60; // 43,200
export const TWO_MONTHS_MINUTES = 2 * ONE_MONTH_MINUTES; // 86,400
export const THREE_MONTHS_MINUTES = 3 * ONE_MONTH_MINUTES; // 129,600
export const SIX_MONTHS_MINUTES = 6 * ONE_MONTH_MINUTES; // 259,200
export const TWELVE_MONTHS_MINUTES = 12 * ONE_MONTH_MINUTES; // 518,400

const KNOWN_PRESETS: Array<{ minutes: number; label: string }> = [
  { minutes: 30, label: '30 минут' },
  { minutes: 45, label: '45 минут' },
  { minutes: 60, label: '1 цаг' },
  { minutes: 90, label: '1.5 цаг' },
  { minutes: 120, label: '2 цаг' },

  { minutes: ONE_MONTH_MINUTES, label: '1 сар' },
  { minutes: TWO_MONTHS_MINUTES, label: '2 сар' },
  { minutes: THREE_MONTHS_MINUTES, label: '3 сар' },
  { minutes: SIX_MONTHS_MINUTES, label: '6 сар' },
  { minutes: TWELVE_MONTHS_MINUTES, label: '12 сар' },
];

export function formatDurationMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 минут';

  const preset = KNOWN_PRESETS.find((p) => p.minutes === minutes);
  if (preset) return preset.label;

  return `${minutes} минут`;
}

/**
 * Booking slot UI currently generates time slots using `service.duration` as a *session length* (minutes).
 * For membership-style durations (>= 1 day), we must not treat them as session length,
 * otherwise the "available time slots" list becomes empty.
 *
 * We decouple booking slot length from membership duration:
 * - membership duration (>= 1 day) => use a default 60-minute slot length for slot generation
 * - normal duration => use the actual duration
 */
export function getSlotDurationMinutesForBooking(serviceDurationMinutes: number): number {
  if (!Number.isFinite(serviceDurationMinutes) || serviceDurationMinutes <= 0) return 60;

  const membershipLikeThresholdMinutes = 24 * 60; // 1 day
  if (serviceDurationMinutes >= membershipLikeThresholdMinutes) return 60;

  return serviceDurationMinutes;
}
