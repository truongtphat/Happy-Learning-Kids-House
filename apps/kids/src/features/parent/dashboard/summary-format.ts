const MIN_VISIBLE_BAR_PERCENT = 4;

export function toMinutes(seconds: number | string): number {
  return Math.round(Number(seconds) / 60);
}

/** For a single lesson: less than a minute is still some time. */
export function startedMinutes(seconds: number | string): number {
  return Number(seconds) > 0 ? Math.max(1, toMinutes(seconds)) : 0;
}

/** Added up in seconds, so seven rounded days cannot drift from the real total. */
export function totalMinutes(days: readonly { seconds: number | string }[]): number {
  return toMinutes(days.reduce((sum, { seconds }) => sum + Number(seconds), 0));
}

export function barPercent(value: number, maxValue: number): number {
  if (maxValue <= 0 || value <= 0) return 0;
  return Math.max(MIN_VISIBLE_BAR_PERCENT, Math.round((100 * value) / maxValue));
}

export function weekdayLabel(isoDate: string, language: string): string {
  return new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

export function dateRangeLabel(from: string, to: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));
}
