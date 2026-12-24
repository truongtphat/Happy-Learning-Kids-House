import type { Level, PackFile } from '@dreamylearn/lesson-schema';
import { buildCatalog, buildLessonPack, buildManifest } from '@dreamylearn/lesson-schema/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  loadCatalog,
  loadLessonPack,
  loadManifest,
  NewerAppNeededError,
  PackLoadError,
  prefetchFiles,
  shouldPrefetch,
} from './load-pack';
import { needsNewerApp } from './newer-lessons';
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

  it('leaves out a level in a language this app does not know', async () => {
    installMemoryCaches();
    const complete = buildCatalog();
    const withFrench = buildCatalog();
    const french = {
      id: 'fr-l1',
      contentLanguage: 'fr',
      title: { en: 'French' },
      lessons: [{ lessonId: 'fr-01', version: 1, title: { en: 'Hello' } }],
    };
    withFrench.islands[0]?.levels.push(french as unknown as Level);
    stubFetch(() => jsonResponse(withFrench));

    expect(await loadCatalog()).toEqual(complete);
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

describe('a lesson made for a newer app', () => {
  const newer = {
    ...buildLessonPack({ lessonId: REF.lessonId }),
    activities: [{ id: 'a1', type: 'future-format' }],
  };

  it('is told apart from a broken one, and remembered', async () => {
    installMemoryCaches();
    stubFetch(() => jsonResponse(newer));
    await expect(loadLessonPack(REF)).rejects.toBeInstanceOf(NewerAppNeededError);
    expect(needsNewerApp(REF.lessonId)).toBe(true);
  });

  it('does not count a broken lesson', async () => {
    installMemoryCaches();
    stubFetch(() => jsonResponse({ schemaVersion: 1 }));
    const broken = loadLessonPack({ lessonId: 'broken-01', version: 1 });
    await expect(broken).rejects.not.toBeInstanceOf(NewerAppNeededError);
    expect(needsNewerApp('broken-01')).toBe(false);
  });
});

describe('loadManifest', () => {
  it('leaves out a sound in a language this app does not know', async () => {
    installMemoryCaches();
    const complete = buildManifest();
    const french = { path: 'fr.webm', bytes: 1, kind: 'audio', lang: 'fr', voiceId: 'chloe' };
    stubFetch(() => jsonResponse({ ...complete, files: [...complete.files, french] }));

    expect(await loadManifest(REF)).toEqual(complete);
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
