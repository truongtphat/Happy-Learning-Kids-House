import { describe, expect, it } from 'vitest';

import { addPlay, dropSentDays, type PlayDays, readPlayDays, secondsOn } from './play-days';

const SATURDAY = '2026-12-19';
const SUNDAY = '2026-12-20';
const saved = (days: PlayDays['days']): PlayDays => ({ sourceId: 'source-1', days });

describe('readPlayDays', () => {
  it('reads what was saved', () => {
    const value = saved([{ date: SUNDAY, seconds: 30 }]);
    expect(readPlayDays(JSON.stringify(value))).toEqual(value);
  });

  it.each([
    null,
    'not json',
    '{}',
    '{"sourceId":"a","days":[null]}',
    '{"sourceId":"a","days":[{"date":"2026-12-20"}]}',
    '{"sourceId":"a","days":[{"date":"2026-12-20","seconds":1,"drawings":"2"}]}',
  ])('starts fresh with a new source from %s', (raw) => {
    const fresh = readPlayDays(raw);
    expect(fresh.days).toEqual([]);
    expect(fresh.sourceId).not.toBe('a');
    expect(readPlayDays(raw).sourceId).not.toBe(fresh.sourceId);
  });
});

describe('addPlay', () => {
  it('keeps the day before when a new day starts', () => {
    const value = addPlay(saved([{ date: SATURDAY, seconds: 600 }]), SUNDAY, { seconds: 10 });
    expect(value).toEqual(
      saved([
        { date: SATURDAY, seconds: 600 },
        { date: SUNDAY, seconds: 10, artSeconds: 0, drawings: 0 },
      ]),
    );
  });

  it('adds to the same day, up to 24 hours', () => {
    const value = addPlay(saved([{ date: SUNDAY, seconds: 86_395 }]), SUNDAY, { seconds: 10 });
    expect(secondsOn(value, SUNDAY)).toBe(86_400);
  });

  it('adds Art corner time and drawings to a day from before the Art corner', () => {
    const old = saved([{ date: SUNDAY, seconds: 60 }]);
    const value = addPlay(old, SUNDAY, { seconds: 10, artSeconds: 10, drawings: 1 });
    expect(value.days).toEqual([{ date: SUNDAY, seconds: 70, artSeconds: 10, drawings: 1 }]);
  });

  it('keeps the latest 31 days', () => {
    let value = saved([]);
    for (let day = 1; day <= 31; day++) {
      value = addPlay(value, `2026-10-${String(day).padStart(2, '0')}`, { seconds: 10 });
    }
    value = addPlay(value, '2026-11-01', { seconds: 10 });
    expect(value.days).toHaveLength(31);
    expect(value.days[0]?.date).toBe('2026-10-02');
  });
});

describe('dropSentDays', () => {
  const value = saved([
    { date: SATURDAY, seconds: 600 },
    { date: SUNDAY, seconds: 60 },
  ]);

  it('drops earlier days and keeps today', () => {
    expect(dropSentDays(value, value.days, SUNDAY).days).toEqual([{ date: SUNDAY, seconds: 60 }]);
  });

  it('keeps time that was added while sending', () => {
    const sent = [{ date: SATURDAY, seconds: 590 }];
    expect(dropSentDays(value, sent, SUNDAY)).toEqual(value);
  });

  it('keeps days that were not sent', () => {
    expect(dropSentDays(value, [], SUNDAY)).toEqual(value);
  });

  it('keeps a day when only a drawing was added after sending', () => {
    const drawn = saved([{ date: SATURDAY, seconds: 600, artSeconds: 60, drawings: 2 }]);
    const sent = [{ date: SATURDAY, seconds: 600, artSeconds: 60, drawings: 1 }];
    expect(dropSentDays(drawn, sent, SUNDAY)).toEqual(drawn);
    expect(dropSentDays(drawn, drawn.days, SUNDAY).days).toEqual([]);
  });
});
