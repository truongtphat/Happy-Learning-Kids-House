import type { PackFile } from '@dreamylearn/lesson-schema';
import { buildCatalog, buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  loadCatalog,
  loadLessonPack,
  PackLoadError,
  prefetchFiles,
  shouldPrefetch,
} from './load-pack';
import { installMemoryCaches, removeMemoryCaches } from './testing/memory-cache';

const REF = { lessonId: 'lang-letters-01', version: 1 };

function stubFetch(handler: (url: string) => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => handler(String(input)));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

afterEach(() => {
  vi.unstubAllGlobals();
  removeMemoryCaches();
});

describe('loadCatalog', () => {
  it('loads and validates the catalog', async () => {
    installMemoryCaches();
    stubFetch(() => jsonResponse(buildCatalog()));

    const catalog = await loadCatalog();

    expect(catalog.islands.length).toBe(5);
  });

  it('rejects an invalid catalog', async () => {
    installMemoryCaches();
    stubFetch(() => jsonResponse({ schemaVersion: 2 }));

    await expect(loadCatalog()).rejects.toBeInstanceOf(PackLoadError);
  });
});

describe('loadLessonPack', () => {
  it('loads a lesson pack from the right URL', async () => {
    installMemoryCaches();
    const fetchMock = stubFetch(() => jsonResponse(buildLessonPack({ lessonId: REF.lessonId })));

    await loadLessonPack(REF);

    expect(fetchMock).toHaveBeenCalledWith('/packs/lang-letters-01/v1/lesson.json');
  });

  it('rejects a pack for another lesson', async () => {
    installMemoryCaches();
    stubFetch(() => jsonResponse(buildLessonPack({ lessonId: 'math-count-01' })));

    await expect(loadLessonPack(REF)).rejects.toThrow('lesson id mismatch');
  });

  it('offline without cache is a load error', async () => {
    installMemoryCaches();
    stubFetch(() => Promise.reject(new TypeError('offline')));

    await expect(loadLessonPack(REF)).rejects.toThrow('offline and not cached');
  });
});

describe('prefetchFiles', () => {
  it('caches files and ignores failures', async () => {
    const store = installMemoryCaches();
    let call = 0;
    stubFetch(() => {
      call += 1;
      if (call === 2) return Promise.reject(new TypeError('offline'));
      return new Response('audio', { status: 200 });
    });
    const files: PackFile[] = [
      { path: 'lesson.json', bytes: 10, kind: 'lesson' },
      { path: 'a.mp3', bytes: 10, kind: 'audio', lang: 'en' },
    ];

    const cached = await prefetchFiles(REF, files);

    expect(cached).toBe(1);
    expect(store.has('/packs/lang-letters-01/v1/lesson.json')).toBe(true);
  });
});

describe('shouldPrefetch', () => {
  it('no prefetch on save-data or 2g', () => {
    expect(shouldPrefetch({ saveData: true })).toBe(false);
    expect(shouldPrefetch({ effectiveType: '2g' })).toBe(false);
    expect(shouldPrefetch({ effectiveType: '4g' })).toBe(true);
    expect(shouldPrefetch(undefined)).toBe(true);
  });
});
