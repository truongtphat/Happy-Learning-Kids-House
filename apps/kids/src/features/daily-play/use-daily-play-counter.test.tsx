import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TICK_SECONDS } from '../eye-health/play-time';
import { countDrawing, setArtOpen } from './art-activity';
import { loadPlayDays, secondsPlayedToday } from './daily-play-storage';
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
    expect(loadPlayDays('child-1').days[0]).toMatchObject({ artSeconds: 0, drawings: 0 });
  });

  it('counts Art corner time as play time, too', async () => {
    renderHook(() => useDailyPlayCounter());
    setArtOpen(true);
    countDrawing('child-1');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(TICK_SECONDS * 1000);
    });
    setArtOpen(false);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(TICK_SECONDS * 1000);
    });

    expect(loadPlayDays('child-1').days).toEqual([
      expect.objectContaining({ seconds: 2 * TICK_SECONDS, artSeconds: TICK_SECONDS, drawings: 1 }),
    ]);
  });
});
