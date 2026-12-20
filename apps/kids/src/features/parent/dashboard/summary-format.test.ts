import { describe, expect, it } from 'vitest';

import { barPercent, toMinutes, weekdayLabel } from './summary-format';

describe('summary format', () => {
  it('toMinutesRounds', () => {
    expect(toMinutes(90)).toBe(2);
    expect(toMinutes(29)).toBe(0);
    expect(toMinutes('120')).toBe(2);
  });

  it('barPercentIsZeroForNoPlay', () => {
    expect(barPercent(0, 600)).toBe(0);
    expect(barPercent(300, 0)).toBe(0);
    expect(barPercent(1, 1000)).toBe(4);
    expect(barPercent(600, 600)).toBe(100);
  });

  it('weekdayLabelUsesLanguage', () => {
    expect(weekdayLabel('2026-12-21', 'en')).toBe('Mon');
  });
});
