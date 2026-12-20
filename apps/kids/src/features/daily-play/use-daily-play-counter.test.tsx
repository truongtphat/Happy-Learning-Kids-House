import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TICK_SECONDS } from '../eye-health/play-time';
import { loadDailyPlay } from './daily-play-storage';
import { useDailyPlayCounter } from './use-daily-play-counter';

vi.mock('../progress/active-child', () => ({
  getActiveChildId: vi.fn(async () => 'child-1'),
}));

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useDailyPlayCounter', () => {
  it('addsTickSecondsWhileVisible', async () => {
    renderHook(() => useDailyPlayCounter());

    await act(async () => {
      vi.advanceTimersByTime(TICK_SECONDS * 1000);
      await vi.runOnlyPendingTimersAsync();
    });

    expect(loadDailyPlay('child-1').seconds).toBe(TICK_SECONDS);
  });
});
