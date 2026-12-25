/** Entries from before the Art corner have only seconds. `artSeconds` are part of `seconds`. */
export type Play = { seconds: number; artSeconds?: number; drawings?: number };
export type PlayDay = Play & { date: string };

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

export function addPlay(playDays: PlayDays, date: string, play: Play): PlayDays {
  const before = playDays.days.find((day) => day.date === date);
  const sum = (key: keyof Play): number => (before?.[key] ?? 0) + (play[key] ?? 0);
  const day: PlayDay = {
    date,
    seconds: Math.min(sum('seconds'), MAX_SECONDS),
    artSeconds: Math.min(sum('artSeconds'), MAX_SECONDS),
    drawings: sum('drawings'),
  };
  const days = [...playDays.days.filter((other) => other.date !== date), day];
  days.sort((first, second) => first.date.localeCompare(second.date));
  return { ...playDays, days: days.slice(-MAX_DAYS) };
}

/** Drops earlier days the server has now. A day that grew while it was being sent stays. */
export function dropSentDays(playDays: PlayDays, sent: PlayDay[], today: string): PlayDays {
  const sentDays = new Map(sent.map((day) => [day.date, day]));
  return {
    ...playDays,
    days: playDays.days.filter((day) => day.date >= today || hasGrown(day, sentDays.get(day.date))),
  };
}

function hasGrown(day: PlayDay, sent: PlayDay | undefined): boolean {
  if (!sent) return true;
  const keys = ['seconds', 'artSeconds', 'drawings'] as const;
  return keys.some((key) => (day[key] ?? 0) > (sent[key] ?? 0));
}

function isPlayDays(value: unknown): value is PlayDays {
  if (typeof value !== 'object' || value === null) return false;
  const { sourceId, days } = value as Partial<PlayDays>;
  return typeof sourceId === 'string' && Array.isArray(days) && days.every(isPlayDay);
}

function isPlayDay(value: unknown): value is PlayDay {
  if (typeof value !== 'object' || value === null) return false;
  const { date, seconds, artSeconds = 0, drawings = 0 } = value as Partial<PlayDay>;
  return typeof date === 'string' && [seconds, artSeconds, drawings].every(Number.isFinite);
}
