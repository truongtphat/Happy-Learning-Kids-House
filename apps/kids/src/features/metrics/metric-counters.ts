import type { ActivityType } from '@dreamylearn/lesson-schema';

export type DeviceClass = 'phone' | 'tablet' | 'desktop';
export type LoadTimeBucket = '<1s' | '1-3s' | '3-6s' | '>6s';

export type Metric =
  | { name: 'session_start' | 'lesson_start' | 'lesson_complete' }
  | { name: 'activity_retry'; bucket: ActivityType }
  | { name: 'load_time'; bucket: LoadTimeBucket };

/** One anonymous total. Never add a field that says who or which lesson. */
export type MetricCount = {
  name: Metric['name'];
  bucket?: string;
  device: DeviceClass;
  day: string;
  count: number;
};

// The same limits as the API's MetricRules.
export const MAX_COUNTERS_PER_REQUEST = 20;
const MAX_COUNT = 500;
const MAX_AGE_DAYS = 7;
const DAY_MS = 86_400_000;

export const utcDay = (now: Date) => now.toISOString().slice(0, 10);

export function parseCounts(raw: string | null, now: Date): MetricCount[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const oldestDay = utcDay(new Date(now.getTime() - MAX_AGE_DAYS * DAY_MS));
    return (parsed as MetricCount[]).filter((entry) => entry?.count > 0 && entry.day >= oldestDay);
  } catch {
    return [];
  }
}

export function addCount(
  counts: MetricCount[],
  metric: Metric,
  device: DeviceClass,
  day: string,
): MetricCount[] {
  const added: MetricCount = { ...metric, device, day, count: 1 };
  const existing = counts.find((entry) => isSameCounter(entry, added));
  if (!existing) return [...counts, added];
  return counts.map((entry) =>
    entry === existing ? { ...entry, count: Math.min(entry.count + 1, MAX_COUNT) } : entry,
  );
}

/** Removes what was sent and keeps anything counted while the request was running. */
export function subtractCounts(counts: MetricCount[], sent: MetricCount[]): MetricCount[] {
  return counts
    .map((entry) => {
      const match = sent.find((sentEntry) => isSameCounter(sentEntry, entry));
      return match ? { ...entry, count: entry.count - match.count } : entry;
    })
    .filter((entry) => entry.count > 0);
}

export function loadTimeBucket(milliseconds: number): LoadTimeBucket {
  if (milliseconds < 1000) return '<1s';
  if (milliseconds < 3000) return '1-3s';
  return milliseconds <= 6000 ? '3-6s' : '>6s';
}

export function deviceClass(width: number, height: number, isTouch: boolean): DeviceClass {
  if (Math.min(width, height) < 600) return 'phone';
  return isTouch ? 'tablet' : 'desktop';
}

function isSameCounter(a: MetricCount, b: MetricCount): boolean {
  return a.name === b.name && a.bucket === b.bucket && a.device === b.device && a.day === b.day;
}
