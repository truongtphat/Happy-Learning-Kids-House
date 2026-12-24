import type { ChildSummary } from './summary-api';
import { totalMinutes } from './summary-format';

export type PlayedDay = Pick<ChildSummary['playDays'][number], 'date' | 'seconds'>;

export type PlayWeek = { from: string; to: string; minutes: number; daysPlayed: number };

const DAYS_PER_WEEK = 7;

export function lastWeek<Day extends PlayedDay>(days: readonly Day[]): Day[] {
  return days.slice(-DAYS_PER_WEEK);
}

/** Sevens of days counted back from today, the newest first. */
export function playWeeks(days: readonly PlayedDay[]): PlayWeek[] {
  const weeks: PlayWeek[] = [];
  for (let end = days.length; end >= DAYS_PER_WEEK; end -= DAYS_PER_WEEK) {
    const week = days.slice(end - DAYS_PER_WEEK, end);
    weeks.push({
      from: week[0]!.date,
      to: week.at(-1)!.date,
      minutes: totalMinutes(week),
      daysPlayed: week.filter(({ seconds }) => Number(seconds) > 0).length,
    });
  }
  return weeks;
}
