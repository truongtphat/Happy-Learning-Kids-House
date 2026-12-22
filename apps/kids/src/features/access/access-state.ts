/** What this device knows about a child's access pass. */
export type StoredAccess = { endsAt?: string; pinHash?: string };

export type PendingRenewal = { id: string; createdAt: string; endsAt: string };

export type AccessState = 'demo' | 'open' | 'closed';

export const DEMO_LESSON_IDS = ['lang-letters-01', 'math-count-01'];

export const PIN_LENGTH = 6;
export const MAX_RENEWAL_DAYS = 7;
export const MAX_PASS_DAYS = 365;
export const ENDS_SOON_DAYS = 3;

const DAY_MS = 86_400_000;

export function isOpen(access: StoredAccess | undefined, now: Date): boolean {
  return access?.endsAt !== undefined && now.getTime() < Date.parse(access.endsAt);
}

export function endsSoon(endsAt: string, now: Date): boolean {
  return Date.parse(endsAt) - now.getTime() < ENDS_SOON_DAYS * DAY_MS;
}

/** The end of the day `days` from now, in this device's time zone. */
export function endOfDay(now: Date, days: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 23, 59, 59, 999);
}

/** One month later, or the last day of a shorter month (31 January → 28 February). */
function endOfDayInOneMonth(now: Date): Date {
  const lastDayOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 2, 0).getDate();
  const day = Math.min(now.getDate(), lastDayOfNextMonth);
  return new Date(now.getFullYear(), now.getMonth() + 1, day, 23, 59, 59, 999);
}

/** Reads a date input's `yyyy-mm-dd` as the end of that day here. */
function endOfChosenDay(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59, 999);
}

export function toDateInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function latestEnd(ends: (string | undefined)[]): string | undefined {
  return ends
    .filter((end): end is string => end !== undefined)
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
}

export type PassLength = 'today' | 'week' | 'month' | 'date';
export type PassChoice = { length: PassLength; date: string };

/** The moment access ends, or undefined when the chosen date is missing or out of range. */
export function passEnd(choice: PassChoice, maxDays: number, now = new Date()): Date | undefined {
  if (choice.length === 'today') return endOfDay(now, 0);
  if (choice.length === 'week') return endOfDay(now, 7);
  if (choice.length === 'month') return endOfDayInOneMonth(now);
  const end = endOfChosenDay(choice.date);
  return end && end > now && end <= endOfDay(now, maxDays) ? end : undefined;
}
