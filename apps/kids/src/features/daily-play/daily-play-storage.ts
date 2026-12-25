import { toLocalDate } from '../../shared/date/local-date';
import {
  addPlay,
  dropSentDays,
  type Play,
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

export function countPlay(childId: string, play: Play, now: Date = new Date()): void {
  savePlayDays(childId, addPlay(loadPlayDays(childId), toLocalDate(now), play));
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
