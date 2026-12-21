import { describe, expect, it } from 'vitest';

import { addDailySeconds, dailyPlayKey, readDailyPlay } from './daily-play';

const TODAY = '2026-12-17';

describe('readDailyPlay', () => {
  it('readsZeroForNullBadJsonAndOtherDays', () => {
    expect(readDailyPlay(null, TODAY)).toEqual({ date: TODAY, seconds: 0 });
    expect(readDailyPlay('not json', TODAY)).toEqual({ date: TODAY, seconds: 0 });
    expect(readDailyPlay(JSON.stringify({ date: '2026-12-16', seconds: 50 }), TODAY)).toEqual({
      date: TODAY,
      seconds: 0,
    });
  });

  it('keepsTodaysSeconds', () => {
    expect(readDailyPlay(JSON.stringify({ date: TODAY, seconds: 120 }), TODAY)).toEqual({
      date: TODAY,
      seconds: 120,
    });
  });

  it('clampsToADay', () => {
    expect(addDailySeconds({ date: TODAY, seconds: 86395 }, 10).seconds).toBe(86400);
    expect(readDailyPlay(JSON.stringify({ date: TODAY, seconds: 999999 }), TODAY).seconds).toBe(
      86400,
    );
  });
});

describe('dailyPlayKey', () => {
  it('scopesTheKeyPerChild', () => {
    expect(dailyPlayKey('child-1')).not.toBe(dailyPlayKey('child-2'));
  });
});
