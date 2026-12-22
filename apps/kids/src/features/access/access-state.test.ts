import { describe, expect, it } from 'vitest';

import { endsSoon, isOpen, latestEnd, passEnd, toDateInput } from './access-state';

const now = new Date(2026, 0, 31, 10, 30);
const iso = (date: Date) => date.toISOString();

describe('access state', () => {
  it('isOpenUntilTheEnd', () => {
    expect(isOpen(undefined, now)).toBe(false);
    expect(isOpen({}, now)).toBe(false);
    expect(isOpen({ endsAt: iso(new Date(now.getTime() + 1)) }, now)).toBe(true);
    expect(isOpen({ endsAt: iso(now) }, now)).toBe(false);
  });

  it('warnsFromThreeDaysBefore', () => {
    expect(endsSoon(iso(new Date(2026, 1, 3, 10, 29)), now)).toBe(true);
    expect(endsSoon(iso(new Date(2026, 1, 3, 10, 31)), now)).toBe(false);
  });

  it('endsAtTheEndOfTheDayHere', () => {
    const date = '';
    expect(passEnd({ length: 'today', date }, 7, now)).toEqual(
      new Date(2026, 0, 31, 23, 59, 59, 999),
    );
    expect(passEnd({ length: 'week', date }, 7, now)).toEqual(
      new Date(2026, 1, 7, 23, 59, 59, 999),
    );
    // 31 January + 1 month is the last day of February.
    expect(passEnd({ length: 'month', date }, 365, now)).toEqual(
      new Date(2026, 1, 28, 23, 59, 59, 999),
    );
  });

  it('acceptsOnlyAChosenDateInRange', () => {
    const chosen = (date: string) => passEnd({ length: 'date', date }, 7, now);
    expect(chosen('2026-01-31')).toEqual(new Date(2026, 0, 31, 23, 59, 59, 999));
    expect(chosen('2026-02-07')).toEqual(new Date(2026, 1, 7, 23, 59, 59, 999));
    expect(chosen('2026-02-08')).toBeUndefined();
    expect(chosen('2026-01-30')).toBeUndefined();
    expect(chosen('')).toBeUndefined();
    expect(toDateInput(now)).toBe('2026-01-31');
  });

  it('picksTheLatestEnd', () => {
    expect(latestEnd([undefined, '2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z'])).toBe(
      '2026-02-01T00:00:00Z',
    );
    expect(latestEnd([undefined])).toBeUndefined();
  });
});
