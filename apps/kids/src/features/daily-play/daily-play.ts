export type DailyPlay = { date: string; seconds: number };

const MAX_SECONDS = 86_400;

export const dailyPlayKey = (childId: string) => `dreamylearn.dailyPlay.${childId}`;

/** A stored value from another day, or unreadable, starts today from zero. */
export function readDailyPlay(raw: string | null, todayDate: string): DailyPlay {
  const fresh = { date: todayDate, seconds: 0 };
  if (!raw) return fresh;
  try {
    const parsed = JSON.parse(raw) as Partial<DailyPlay>;
    if (parsed.date !== todayDate) return fresh;
    return { date: todayDate, seconds: clampSeconds(Number(parsed.seconds)) };
  } catch {
    return fresh;
  }
}

export function addDailySeconds(value: DailyPlay, seconds: number): DailyPlay {
  return { ...value, seconds: clampSeconds(value.seconds + seconds) };
}

function clampSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return 0;
  return Math.min(Math.max(seconds, 0), MAX_SECONDS);
}
