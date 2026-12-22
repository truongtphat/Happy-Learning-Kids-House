import { afterEach, describe, expect, it, vi } from 'vitest';

import { toLocalDate } from './local-date';

afterEach(() => vi.unstubAllEnvs());

describe('toLocalDate', () => {
  it.each([
    ['Asia/Ho_Chi_Minh', '2026-12-17T16:59:00Z', '2026-12-17'],
    ['Asia/Ho_Chi_Minh', '2026-12-17T17:00:00Z', '2026-12-18'],
    ['America/New_York', '2026-12-18T04:00:00Z', '2026-12-17'],
  ])('startsTheDayAtMidnightIn %s', (timeZone, instant, expected) => {
    vi.stubEnv('TZ', timeZone);
    expect(toLocalDate(new Date(instant))).toBe(expected);
  });
});
