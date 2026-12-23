import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TICK_SECONDS } from '../eye-health/play-time';
import { secondsPlayedToday } from './daily-play-storage';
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
      await vi.advanceTimersByTimeAsync(TICK_SECONDS * 1000);
    });

    expect(secondsPlayedToday('child-1')).toBe(TICK_SECONDS);
  });
});
