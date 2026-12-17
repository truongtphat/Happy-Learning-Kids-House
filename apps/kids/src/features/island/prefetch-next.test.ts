import type { LessonRef } from '@dreamylearn/lesson-schema';
import { buildCatalog, buildManifest } from '@dreamylearn/lesson-schema/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { browserConnection, loadManifest, prefetchFiles } from '../packs';
import { lessonsToPrefetch, pickVoice, prefetchLessons } from './prefetch-next';

vi.mock('../packs', async (original) => ({
  ...(await original<typeof import('../packs')>()),
  loadManifest: vi.fn(async () => buildManifest()),
  prefetchFiles: vi.fn(async () => 1),
  browserConnection: vi.fn(() => undefined),
}));

function ref(lessonId: string): LessonRef {
  return { lessonId, version: 1, title: { en: lessonId } };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('prefetch-next', () => {
  it('prefetches the next lesson and the one after', () => {
    const ids = lessonsToPrefetch(buildCatalog(), ref('lang-letters-01')).map(
      (lesson) => lesson.lessonId,
    );
    expect(ids).toEqual(['lang-letters-01', 'lang-letters-02']);
  });

  it('picks the default voice that will play', () => {
    expect(pickVoice('en', ['voice-jack-us', 'voice-emma-gb'])).toBe('voice-emma-gb');
    expect(pickVoice('vi', [])).toBeUndefined();
  });

  it('downloads only the needed files', async () => {
    await prefetchLessons([ref('lang-letters-01')], 'language', 'vi');

    const paths = (vi.mocked(prefetchFiles).mock.calls[0]?.[1] ?? []).map((file) => file.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        'lesson.json',
        'cat.webp',
        'a1-prompt-en-emma.webm',
        'a1-prompt-vi-lan.webm',
      ]),
    );
    expect(paths).not.toContain('a1-prompt-en-jack.webm');
  });

  it('skips on a slow connection', async () => {
    vi.mocked(browserConnection).mockReturnValueOnce({ saveData: true });

    await prefetchLessons([ref('lang-letters-01')], 'language', 'en');

    expect(loadManifest).not.toHaveBeenCalled();
  });

  it("a failing manifest doesn't throw", async () => {
    vi.mocked(loadManifest).mockRejectedValueOnce(new Error('offline'));

    await expect(
      prefetchLessons([ref('lang-letters-01')], 'language', 'en'),
    ).resolves.toBeUndefined();
  });
});
