const MIN_VISIBLE_BAR_PERCENT = 4;

export function toMinutes(seconds: number | string): number {
  return Math.round(Number(seconds) / 60);
}

/** Added up in seconds, so seven rounded days cannot drift from the real total. */
export function totalMinutes(days: readonly { seconds: number | string }[]): number {
  return toMinutes(days.reduce((sum, { seconds }) => sum + Number(seconds), 0));
}

export function barPercent(seconds: number | string, maxSeconds: number | string): number {
  const playedSeconds = Number(seconds);
  const maxPlayedSeconds = Number(maxSeconds);
  if (maxPlayedSeconds <= 0 || playedSeconds <= 0) return 0;
  return Math.max(MIN_VISIBLE_BAR_PERCENT, Math.round((100 * playedSeconds) / maxPlayedSeconds));
}

export function weekdayLabel(isoDate: string, language: string): string {
  return new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}
