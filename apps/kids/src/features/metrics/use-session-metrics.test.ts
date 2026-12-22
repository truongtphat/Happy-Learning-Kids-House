import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { loadCounts } from './count-metric';

const activeChild = vi.hoisted(() => ({ id: 'child-1' }));
vi.mock('../progress/active-child', () => ({
  getActiveChildId: vi.fn(async () => activeChild.id),
}));
vi.mock('./send-metrics', () => ({ startSendingMetrics: vi.fn() }));

let useSessionMetrics: () => void;

beforeEach(async () => {
  vi.resetModules();
  activeChild.id = 'child-1';
  ({ useSessionMetrics } = await import('./use-session-metrics'));
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('useSessionMetrics', () => {
  it('counts one session and one load time per app load', async () => {
    renderHook(() => useSessionMetrics());
    renderHook(() => useSessionMetrics());
    await vi.waitFor(() =>
      expect(loadCounts().map((entry) => [entry.name, entry.count])).toEqual([
        ['session_start', 1],
        ['load_time', 1],
      ]),
    );
  });

  it('counts nothing without an account', async () => {
    activeChild.id = LOCAL_CHILD_ID;
    renderHook(() => useSessionMetrics());
    const { startSendingMetrics } = await import('./send-metrics');
    await vi.waitFor(() => expect(startSendingMetrics).toHaveBeenCalled());
    expect(loadCounts()).toEqual([]);
  });

  it('does not count the staff preview', () => {
    window.history.replaceState(null, '', '/preview');
    renderHook(() => useSessionMetrics());
    expect(loadCounts()).toEqual([]);
  });
});
