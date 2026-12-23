import { toLocalDate } from '../../shared/date/local-date';

export type PlayedElsewhere = { date: string; seconds: number };

const playedElsewhereKey = (childId: string) => `dreamylearn.playedElsewhere.${childId}`;

/** Time on the child's other devices, as the last sync knew it. */
export function savePlayedElsewhere(childId: string, value: PlayedElsewhere): void {
  try {
    localStorage.setItem(playedElsewhereKey(childId), JSON.stringify(value));
  } catch {
    // Storage unavailable: only this device counts.
  }
}

/** A total from another day, or an unreadable one, counts as nothing. */
export function secondsPlayedElsewhere(childId: string, now: Date = new Date()): number {
  try {
    const raw = localStorage.getItem(playedElsewhereKey(childId));
    const { date, seconds } = JSON.parse(raw ?? '{}') as Partial<PlayedElsewhere>;
    return date === toLocalDate(now) && Number.isFinite(seconds) ? Number(seconds) : 0;
  } catch {
    return 0;
  }
}
