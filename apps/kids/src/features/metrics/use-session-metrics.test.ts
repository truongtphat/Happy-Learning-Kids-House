import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loadCounts } from './count-metric';

vi.mock('./send-metrics', () => ({ startSendingMetrics: vi.fn() }));

let useSessionMetrics: () => void;

beforeEach(async () => {
  vi.resetModules();
  ({ useSessionMetrics } = await import('./use-session-metrics'));
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('useSessionMetrics', () => {
  it('counts one session and one load time per app load', () => {
    renderHook(() => useSessionMetrics());
    renderHook(() => useSessionMetrics());
    expect(loadCounts().map((entry) => [entry.name, entry.count])).toEqual([
      ['session_start', 1],
      ['load_time', 1],
    ]);
  });

  it('does not count the staff preview', () => {
    window.history.replaceState(null, '', '/preview');
    renderHook(() => useSessionMetrics());
    expect(loadCounts()).toEqual([]);
  });
});
