import { describe, expect, it } from 'vitest';

import { buildCatalog, buildManifest } from './testing/build-catalog';
import { validateCatalog, validateManifest } from './validate';
import { voiceSchema } from './voice';

describe('pack manifest', () => {
  it('accepts a valid manifest', () => {
    expect(validateManifest(buildManifest()).ok).toBe(true);
  });

  it('rejects folder paths and traversal', () => {
    for (const path of ['../x.json', 'audio/a.webm']) {
      const result = validateManifest(
        buildManifest({
          files: [
            { path: 'lesson.json', bytes: 1, kind: 'lesson' },
            { path, bytes: 1, kind: 'image' },
          ],
        }),
      );
      expect(result.ok).toBe(false);
      expect(result.ok === false && result.errors.join('\n')).toContain('flat file name');
    }
  });

  it('needs exactly one lesson.json', () => {
    const result = validateManifest(
      buildManifest({ files: [{ path: 'cat.webp', bytes: 1, kind: 'image' }] }),
    );
    expect(result.ok === false && result.errors.join('\n')).toContain('exactly one lesson.json');
  });

  it('rejects duplicate file paths', () => {
    const cat = { path: 'cat.webp', bytes: 1, kind: 'image' as const };
    const result = validateManifest(
      buildManifest({ files: [{ path: 'lesson.json', bytes: 1, kind: 'lesson' }, cat, cat] }),
    );
    expect(result.ok === false && result.errors.join('\n')).toContain('duplicate file path');
  });

  it('audio needs language and voice', () => {
    const result = validateManifest(
      buildManifest({
        files: [
          { path: 'lesson.json', bytes: 1, kind: 'lesson' },
          { path: 'a1.webm', bytes: 1, kind: 'audio', lang: 'en' },
        ],
      }),
    );
    expect(result.ok === false && result.errors.join('\n')).toContain(
      'audio needs lang and voiceId',
    );
  });
});

describe('catalog', () => {
  it('accepts a valid catalog', () => {
    expect(validateCatalog(buildCatalog()).ok).toBe(true);
  });

  it('rejects a duplicate island', () => {
    const catalog = buildCatalog();
    const result = validateCatalog(
      buildCatalog({ islands: [...catalog.islands, catalog.islands[0]!] }),
    );
    expect(result.ok === false && result.errors.join('\n')).toContain('duplicate island');
  });

  it('a live island needs a level', () => {
    const catalog = buildCatalog();
    const islands = catalog.islands.map((island) =>
      island.id === 'language' ? { ...island, levels: [] } : island,
    );
    const result = validateCatalog(buildCatalog({ islands }));
    expect(result.ok === false && result.errors.join('\n')).toContain('live island needs a level');
  });

  it('rejects a lesson listed twice', () => {
    const catalog = buildCatalog();
    const islands = catalog.islands.map((island) =>
      island.id === 'language'
        ? {
            ...island,
            levels: [
              {
                ...island.levels[0]!,
                lessons: [
                  ...island.levels[0]!.lessons,
                  { lessonId: 'math-count-01', version: 1, title: { en: 'Count to 5' } },
                ],
              },
            ],
          }
        : island,
    );
    const result = validateCatalog(buildCatalog({ islands }));
    expect(result.ok === false && result.errors.join('\n')).toContain('duplicate lesson');
  });

  it('accepts scenes on an island and on a lesson', () => {
    const catalog = buildCatalog();
    catalog.islands[0]!.scene = { sceneId: 'forest', version: 1 };
    catalog.islands[0]!.levels[0]!.lessons[0]!.scene = { sceneId: 'farm', version: 2 };
    expect(validateCatalog(catalog)).toEqual({ ok: true, value: catalog });
  });

  it('refuses a lesson named like a folder of the packs', () => {
    const catalog = buildCatalog();
    catalog.islands[0]!.levels[0]!.lessons[0]!.lessonId = 'scenes';
    const result = validateCatalog(catalog);
    expect(result.ok === false && result.errors.join('\n')).toContain('reserved name');
  });

  it('coming-soon islands may be empty', () => {
    const science = buildCatalog().islands.find((island) => island.id === 'science');
    expect(science?.levels).toEqual([]);
    expect(validateCatalog(buildCatalog()).ok).toBe(true);
  });
});

describe('voice', () => {
  it('accepts a voice', () => {
    expect(
      voiceSchema.safeParse({
        id: 'voice-lan-vi',
        name: 'Ms. Lan',
        language: 'vi',
        accent: 'vi-VN',
        kind: 'human',
      }).success,
    ).toBe(true);
  });
});
