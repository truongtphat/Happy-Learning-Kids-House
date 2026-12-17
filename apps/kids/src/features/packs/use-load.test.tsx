import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useLoad } from './use-load';

describe('useLoad', () => {
  it('goes from loading to ready', async () => {
    const load = vi.fn(async (key: string) => `value:${key}`);

    const { result } = renderHook(() => useLoad('k', load));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current).toMatchObject({ status: 'ready', value: 'value:k' });
  });

  it('reports errors', async () => {
    const load = vi.fn(async () => Promise.reject(new Error('boom')));

    const { result } = renderHook(() => useLoad('k', load));

    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('waits for a key', () => {
    const load = vi.fn(async () => 'never');

    const { result } = renderHook(() => useLoad<string, string>(null, load));

    expect(result.current.status).toBe('loading');
    expect(load).not.toHaveBeenCalled();
  });

  it('reload loads again', async () => {
    const load = vi.fn(async () => 'v');
    const { result } = renderHook(() => useLoad('k', load));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => result.current.reload());

    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });
});
