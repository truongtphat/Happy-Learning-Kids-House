import type { Catalog } from '../catalog';
import type { PackManifest } from '../pack-manifest';

const LESSON_FILE = { path: 'lesson.json', bytes: 1200, kind: 'lesson' } as const;

export function buildCatalog(overrides: Partial<Catalog> = {}): Catalog {
  const catalog: Catalog = {
    schemaVersion: 1,
    islands: [
      {
        id: 'language',
        status: 'live',
        levels: [
          {
            id: 'lang-l1',
            title: { en: 'Letters', vi: 'Chữ cái' },
            lessons: [
              {
                lessonId: 'lang-letters-01',
                version: 1,
                title: { en: 'Letters A to E', vi: 'Chữ A đến E' },
              },
              {
                lessonId: 'lang-letters-02',
                version: 1,
                title: { en: 'Letters F to J', vi: 'Chữ F đến J' },
              },
            ],
          },
        ],
      },
      {
        id: 'math',
        status: 'live',
        levels: [
          {
            id: 'math-l1',
            title: { en: 'Counting', vi: 'Đếm' },
            lessons: [
              {
                lessonId: 'math-count-01',
                version: 1,
                title: { en: 'Count to 5', vi: 'Đếm đến 5' },
              },
            ],
          },
        ],
      },
      { id: 'science', status: 'coming_soon', levels: [] },
      { id: 'logic', status: 'coming_soon', levels: [] },
      { id: 'stories', status: 'coming_soon', levels: [] },
    ],
  };
  return { ...catalog, ...overrides };
}

export function buildManifest(overrides: Partial<PackManifest> = {}): PackManifest {
  const manifest: PackManifest = {
    schemaVersion: 1,
    lessonId: 'lang-letters-01',
    version: 1,
    files: [
      LESSON_FILE,
      { path: 'cat.webp', bytes: 5000, kind: 'image' },
      {
        path: 'a1-prompt-en-emma.webm',
        bytes: 8000,
        kind: 'audio',
        lang: 'en',
        voiceId: 'voice-emma-gb',
      },
      {
        path: 'a1-prompt-en-jack.webm',
        bytes: 8000,
        kind: 'audio',
        lang: 'en',
        voiceId: 'voice-jack-us',
      },
      {
        path: 'a1-prompt-vi-lan.webm',
        bytes: 8000,
        kind: 'audio',
        lang: 'vi',
        voiceId: 'voice-lan-vi',
      },
    ],
  };
  return { ...manifest, ...overrides };
}
