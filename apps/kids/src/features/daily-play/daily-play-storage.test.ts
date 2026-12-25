import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { countPlay, loadPlayDays, removeSentDays, secondsPlayedToday } from './daily-play-storage';

const SATURDAY = new Date(2026, 11, 19, 10);
const SUNDAY = new Date(2026, 11, 20, 10);

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('daily play storage', () => {
  it('counts per child, each with its own source', () => {
    countPlay('child-1', { seconds: 30 }, SUNDAY);
    countPlay('child-2', { seconds: 90 }, SUNDAY);

    expect(secondsPlayedToday('child-1', SUNDAY)).toBe(30);
    expect(secondsPlayedToday('child-2', SUNDAY)).toBe(90);
    expect(loadPlayDays('child-1').sourceId).not.toBe(loadPlayDays('child-2').sourceId);
  });

  it('keeps one source while days come and go', () => {
    countPlay('child-1', { seconds: 30 }, SATURDAY);
    const { sourceId, days } = loadPlayDays('child-1');
    countPlay('child-1', { seconds: 10 }, SUNDAY);
    removeSentDays('child-1', days, '2026-12-20');

    expect(loadPlayDays('child-1')).toEqual({
      sourceId,
      days: [{ date: '2026-12-20', seconds: 10, artSeconds: 0, drawings: 0 }],
    });
  });

  it('counts nothing when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    countPlay('child-1', { seconds: 30 }, SUNDAY);
    expect(secondsPlayedToday('child-1', SUNDAY)).toBe(0);
  });
});
