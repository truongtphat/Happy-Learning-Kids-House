import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { getAccessState } from '../access';
import { isTimeUpNow } from '../time-limit';
import { useSessionEnd } from './use-session-end';

vi.mock('../access', () => ({ getAccessState: vi.fn(async () => 'open') }));
vi.mock('../time-limit', () => ({ isTimeUpNow: vi.fn(async () => false) }));

const minutes = (count: number) => act(() => vi.advanceTimersByTimeAsync(count * 60_000));

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(isTimeUpNow).mockResolvedValue(false);
  vi.mocked(getAccessState).mockResolvedValue('open');
});
afterEach(() => vi.useRealTimers());

it('waits for the finger and the last save before it tells the end', async () => {
  let finish: () => void = () => undefined;
  const settle = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  const { result } = renderHook(() => useSessionEnd(settle));
  await minutes(3);
  expect(settle).not.toHaveBeenCalled();

  vi.mocked(isTimeUpNow).mockResolvedValue(true);
  await minutes(2);
  expect(settle).toHaveBeenCalledOnce();
  expect(result.current).toBeNull();

  await act(async () => finish());
  expect(result.current).toBe('timeUp');
});

it('tells when the access of the child ended', async () => {
  vi.mocked(getAccessState).mockResolvedValue('closed');
  const { result } = renderHook(() => useSessionEnd(vi.fn(async () => undefined)));
  await minutes(1);
  expect(result.current).toBe('closed');
});
