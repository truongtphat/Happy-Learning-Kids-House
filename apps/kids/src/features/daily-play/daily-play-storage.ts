import { toLocalDate } from '../../shared/date/local-date';
import {
  addPlaySeconds,
  dropSentDays,
  type PlayDay,
  type PlayDays,
  readPlayDays,
  secondsOn,
} from './play-days';

export const playDaysKey = (childId: string) => `dreamylearn.playDays.${childId}`;

export function loadPlayDays(childId: string): PlayDays {
  let raw: string | null;
  try {
    raw = localStorage.getItem(playDaysKey(childId));
  } catch {
    raw = null;
  }
  return readPlayDays(raw);
}

export function secondsPlayedToday(childId: string, now: Date = new Date()): number {
  return secondsOn(loadPlayDays(childId), toLocalDate(now));
}

export function countPlaySeconds(childId: string, seconds: number, now: Date = new Date()): void {
  savePlayDays(childId, addPlaySeconds(loadPlayDays(childId), toLocalDate(now), seconds));
}

export function removeSentDays(childId: string, sent: PlayDay[], today: string): void {
  if (sent.length === 0) return;
  savePlayDays(childId, dropSentDays(loadPlayDays(childId), sent, today));
}

function savePlayDays(childId: string, value: PlayDays): void {
  try {
    localStorage.setItem(playDaysKey(childId), JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode): the seconds are not kept.
  }
}
