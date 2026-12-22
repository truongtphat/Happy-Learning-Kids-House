import { describe, expect, it } from 'vitest';

import { toLocalDate } from '../../shared/date/local-date';
import {
  BREAK_INTERVAL_SECONDS,
  isBreakDue,
  type PlayTime,
  readPlayTime,
  takeBreak,
} from './play-time';

const NOW = new Date('2026-12-17T10:00:00Z');

describe('play-time', () => {
  it('starts fresh without saved data', () => {
    expect(readPlayTime(null, NOW)).toEqual({
      date: toLocalDate(NOW),
      playedSeconds: 0,
      lastBreakAtSeconds: 0,
    });
  });

  it('starts fresh on a new day', () => {
    const yesterday = JSON.stringify({
      date: '2026-12-16',
      playedSeconds: 500,
      lastBreakAtSeconds: 0,
    });
    expect(readPlayTime(yesterday, NOW).playedSeconds).toBe(0);
  });

  it('ignores broken saved data', () => {
    expect(readPlayTime('{oops', NOW)).toEqual({
      date: toLocalDate(NOW),
      playedSeconds: 0,
      lastBreakAtSeconds: 0,
    });
  });

  it('break is due after 15 minutes', () => {
    expect(isBreakDue({ date: '2026-12-17', playedSeconds: 900, lastBreakAtSeconds: 0 })).toBe(
      true,
    );
    expect(isBreakDue({ date: '2026-12-17', playedSeconds: 890, lastBreakAtSeconds: 0 })).toBe(
      false,
    );
  });

  it('taking a break resets the interval', () => {
    const playTime: PlayTime = { date: '2026-12-17', playedSeconds: 900, lastBreakAtSeconds: 0 };
    const afterBreak = takeBreak(playTime);
    expect(isBreakDue(afterBreak)).toBe(false);
    expect(
      isBreakDue({
        ...afterBreak,
        playedSeconds: afterBreak.playedSeconds + BREAK_INTERVAL_SECONDS,
      }),
    ).toBe(true);
  });
});
