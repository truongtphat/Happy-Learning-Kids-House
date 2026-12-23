import { describe, expect, it } from 'vitest';

import { lastWeek, playWeeks } from './play-weeks';

const DAY_MS = 86_400_000;

/** 28 days up to and including 2027-01-05. */
function days(secondsOf: (index: number) => number) {
  const last = Date.UTC(2027, 0, 5);
  return Array.from({ length: 28 }, (_, index) => ({
    date: new Date(last - (27 - index) * DAY_MS).toISOString().slice(0, 10),
    seconds: secondsOf(index),
  }));
}

describe('playWeeks', () => {
  it('makes four weeks of seven days, the newest first, across a new year', () => {
    expect(playWeeks(days(() => 0)).map(({ from, to }) => [from, to])).toEqual([
      ['2026-12-30', '2027-01-05'],
      ['2026-12-23', '2026-12-29'],
      ['2026-12-16', '2026-12-22'],
      ['2026-12-09', '2026-12-15'],
    ]);
  });

  it('counts only the days with play time', () => {
    const [newest, before] = playWeeks(days((index) => (index >= 25 ? 600 : 0)));
    expect(newest).toMatchObject({ minutes: 30, daysPlayed: 3 });
    expect(before).toMatchObject({ minutes: 0, daysPlayed: 0 });
  });

  it('rounds once, after adding up', () => {
    // 7 x 80 seconds is 9.3 minutes; rounded per day it would be 7.
    expect(playWeeks(days(() => 80))[0]?.minutes).toBe(9);
  });

  it('is empty without days', () => {
    expect(playWeeks([])).toEqual([]);
  });
});

it('keeps the last seven days for the chart', () => {
  expect(lastWeek(days(() => 0)).map(({ date }) => date)).toEqual([
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
    '2027-01-04',
    '2027-01-05',
  ]);
});
