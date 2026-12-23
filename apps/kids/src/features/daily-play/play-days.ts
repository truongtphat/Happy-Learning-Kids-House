export type PlayDay = { date: string; seconds: number };

/** The days this device has not handed over completely, and always today. */
export type PlayDays = {
  /** A random number for this child on this device, so the server can add up several devices. */
  sourceId: string;
  /** Oldest first. */
  days: PlayDay[];
};

const MAX_SECONDS = 86_400;
// The API takes at most this many days per request.
const MAX_DAYS = 31;

/** A missing or damaged entry starts fresh, also with a new source: its old days are gone. */
export function readPlayDays(raw: string | null): PlayDays {
  try {
    const parsed: unknown = JSON.parse(raw ?? '');
    if (isPlayDays(parsed)) return parsed;
  } catch {
    // Falls through to a fresh entry.
  }
  return { sourceId: crypto.randomUUID(), days: [] };
}

export function secondsOn({ days }: PlayDays, date: string): number {
  return days.find((day) => day.date === date)?.seconds ?? 0;
}

export function addPlaySeconds(playDays: PlayDays, date: string, seconds: number): PlayDays {
  const total = Math.min(secondsOn(playDays, date) + seconds, MAX_SECONDS);
  const days = [...playDays.days.filter((day) => day.date !== date), { date, seconds: total }];
  days.sort((first, second) => first.date.localeCompare(second.date));
  return { ...playDays, days: days.slice(-MAX_DAYS) };
}

/** Drops earlier days the server has now. Time added while they were being sent stays. */
export function dropSentDays(playDays: PlayDays, sent: PlayDay[], today: string): PlayDays {
  const sentSeconds = new Map(sent.map(({ date, seconds }) => [date, seconds]));
  return {
    ...playDays,
    days: playDays.days.filter(
      ({ date, seconds }) => date >= today || seconds > (sentSeconds.get(date) ?? -1),
    ),
  };
}

function isPlayDays(value: unknown): value is PlayDays {
  if (typeof value !== 'object' || value === null) return false;
  const { sourceId, days } = value as Partial<PlayDays>;
  return typeof sourceId === 'string' && Array.isArray(days) && days.every(isPlayDay);
}

function isPlayDay(value: unknown): value is PlayDay {
  if (typeof value !== 'object' || value === null) return false;
  const { date, seconds } = value as Partial<PlayDay>;
  return typeof date === 'string' && Number.isFinite(seconds);
}
