import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startNewestApp } from './start-newest-app';

const reload = vi.fn();

function useServiceWorker(getRegistration: () => Promise<unknown>) {
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration } });
}

function newWorker(state: string) {
  return Object.assign(new EventTarget(), { state });
}

describe('startNewestApp', () => {
  beforeEach(() => vi.stubGlobal('location', { reload }));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    reload.mockClear();
  });

  it('waits until the new app is installed, then starts it', async () => {
    const worker = newWorker('installing');
    const update = vi.fn(async () => undefined);
    useServiceWorker(async () => ({ update, installing: worker, waiting: null }));
    const started = startNewestApp();
    await vi.waitFor(() => expect(update).toHaveBeenCalledOnce());
    expect(reload).not.toHaveBeenCalled();
    worker.state = 'activated';
    worker.dispatchEvent(new Event('statechange'));
    await started;
    expect(reload).toHaveBeenCalledOnce();
  });

  it('does not wait for ever', async () => {
    vi.useFakeTimers();
    useServiceWorker(async () => ({
      update: async () => undefined,
      installing: newWorker('installing'),
    }));
    const started = startNewestApp();
    await vi.advanceTimersByTimeAsync(15_000);
    await started;
    expect(reload).toHaveBeenCalledOnce();
  });

  it.each([
    ['there is no new app', async () => ({ update: async () => undefined, installing: null })],
    ['nothing is installed', async () => undefined],
    ['the check fails', async () => ({ update: () => Promise.reject(new TypeError('offline')) })],
  ])('starts anew when %s', async (_name, getRegistration) => {
    useServiceWorker(getRegistration);
    await startNewestApp();
    expect(reload).toHaveBeenCalledOnce();
  });
});
