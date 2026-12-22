import { toLocalDate } from '../../shared/date/local-date';
import { type DailyPlay, dailyPlayKey, readDailyPlay } from './daily-play';

export function loadDailyPlay(childId: string, now: Date = new Date()): DailyPlay {
  let raw: string | null;
  try {
    raw = localStorage.getItem(dailyPlayKey(childId));
  } catch {
    raw = null;
  }
  return readDailyPlay(raw, toLocalDate(now));
}

export function saveDailyPlay(childId: string, value: DailyPlay): void {
  try {
    localStorage.setItem(dailyPlayKey(childId), JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode): the day's seconds are not kept.
  }
}
