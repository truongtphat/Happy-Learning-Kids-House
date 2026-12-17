import { afterEach, describe, expect, it, vi } from 'vitest';

import { cachedFetch } from './pack-cache';
import { installMemoryCaches, removeMemoryCaches } from './testing/memory-cache';

const URL_ONE = '/packs/lang-letters-01/v1/lesson.json';

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

afterEach(() => {
  vi.unstubAllGlobals();
  removeMemoryCaches();
});

describe('cachedFetch', () => {
  it('cache-first uses the cache', async () => {
    const store = installMemoryCaches();
    store.set(URL_ONE, jsonResponse({ cached: true }));
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const response = await cachedFetch(URL_ONE, 'cache-first');

    expect(await response.json()).toEqual({ cached: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('cache-first stores what it fetched', async () => {
    const store = installMemoryCaches();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ fresh: true })),
    );

    await cachedFetch(URL_ONE, 'cache-first');

    expect(store.has(URL_ONE)).toBe(true);
  });

  it('network-first prefers the network', async () => {
    const store = installMemoryCaches();
    store.set('/packs/catalog.json', jsonResponse({ version: 'old' }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ version: 'new' })),
    );

    const response = await cachedFetch('/packs/catalog.json', 'network-first');

    expect(await response.json()).toEqual({ version: 'new' });
  });

  it('network-first falls back offline', async () => {
    const store = installMemoryCaches();
    store.set('/packs/catalog.json', jsonResponse({ version: 'cached' }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('offline'))),
    );

    const response = await cachedFetch('/packs/catalog.json', 'network-first');

    expect(await response.json()).toEqual({ version: 'cached' });
  });

  it('works without Cache Storage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ plain: true })),
    );

    const response = await cachedFetch(URL_ONE, 'cache-first');

    expect(await response.json()).toEqual({ plain: true });
  });
});
