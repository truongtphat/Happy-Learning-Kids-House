import { describe, expect, it } from 'vitest';

import { getTimeLimitMinutes, isTimeUp, parseTimeLimit, setTimeLimitMinutes } from './time-limit';

describe('time limit', () => {
  it('parsesOnlyKnownOptions', () => {
    expect(parseTimeLimit('30')).toBe(30);
    expect(parseTimeLimit('25')).toBe(0);
    expect(parseTimeLimit('abc')).toBe(0);
    expect(parseTimeLimit(null)).toBe(0);
  });

  it('isTimeUpNeedsALimit', () => {
    expect(isTimeUp(999_999, 0)).toBe(false);
    expect(isTimeUp(1799, 30)).toBe(false);
    expect(isTimeUp(1800, 30)).toBe(true);
  });

  it('storesPerChild', () => {
    setTimeLimitMinutes('child-a', 15);
    setTimeLimitMinutes('child-b', 60);
    expect(getTimeLimitMinutes('child-a')).toBe(15);
    expect(getTimeLimitMinutes('child-b')).toBe(60);
  });
});
