import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type Scene, validateManifest } from '@dreamylearn/lesson-schema';
import { buildCatalog, buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { buildScene } from '@dreamylearn/lesson-schema/testing/scene';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildPacks } from './build-packs';

const LESSON_ID = 'lang-letters-01';

function writeJson(path: string, data: unknown): void {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, JSON.stringify(data));
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

describe('buildPacks', () => {
  let contentDir: string;
  let outDir: string;

  beforeEach(() => {
    contentDir = mkdtempSync(join(tmpdir(), 'dl-packs-'));
    outDir = join(contentDir, 'out');
    const catalog = buildCatalog({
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
                  lessonId: LESSON_ID,
                  version: 1,
                  title: { en: 'Letters A to E', vi: 'Chữ A đến E' },
                },
              ],
            },
          ],
        },
        { id: 'math', status: 'coming_soon', levels: [] },
      ],
    });
    writeJson(join(contentDir, 'catalog.json'), catalog);
    writeJson(
      join(contentDir, 'seed', LESSON_ID, 'lesson.json'),
      buildLessonPack({ lessonId: LESSON_ID }),
    );
  });

  afterEach(() => {
    rmSync(contentDir, { recursive: true, force: true });
  });

  it('builds lesson, manifest and catalog', () => {
    const result = buildPacks(contentDir, outDir);

    expect(result).toEqual({ lessons: 1, scenes: 0, files: 3 });
    expect(readJson(join(outDir, LESSON_ID, 'v1', 'lesson.json'))).toMatchObject({
      lessonId: LESSON_ID,
    });
    expect(existsSync(join(outDir, 'catalog.json'))).toBe(true);
  });

  it('the manifest lists files with sizes', () => {
    buildPacks(contentDir, outDir);
    const manifest = readJson(join(outDir, LESSON_ID, 'v1', 'manifest.json'));

    expect(validateManifest(manifest).ok).toBe(true);
    const lessonEntry = (manifest as { files: { path: string; bytes: number }[] }).files.find(
      (file) => file.path === 'lesson.json',
    );
    expect(lessonEntry?.bytes).toBe(statSync(join(outDir, LESSON_ID, 'v1', 'lesson.json')).size);
  });

  it('copies images into the manifest', () => {
    writeFileSync(join(contentDir, 'seed', LESSON_ID, 'cat.webp'), Buffer.from([1, 2, 3]));
    buildPacks(contentDir, outDir);
    const manifest = readJson(join(outDir, LESSON_ID, 'v1', 'manifest.json')) as {
      files: { path: string; kind: string }[];
    };

    expect(manifest.files).toContainEqual(
      expect.objectContaining({ path: 'cat.webp', kind: 'image' }),
    );
    expect(existsSync(join(outDir, LESSON_ID, 'v1', 'cat.webp'))).toBe(true);
  });

  it('rejects an invalid lesson', () => {
    writeJson(join(contentDir, 'seed', LESSON_ID, 'lesson.json'), {
      ...buildLessonPack({ lessonId: LESSON_ID }),
      schemaVersion: 2,
    });

    expect(() => buildPacks(contentDir, outDir)).toThrow(LESSON_ID);
  });

  it('rejects a level in an unknown language, although the app would only leave it out', () => {
    const catalog = readJson(join(contentDir, 'catalog.json')) as ReturnType<typeof buildCatalog>;
    const [level] = catalog.islands[0]?.levels ?? [];
    writeJson(join(contentDir, 'catalog.json'), {
      ...catalog,
      islands: [{ ...catalog.islands[0], levels: [{ ...level, contentLanguage: 'fr' }] }],
    });

    expect(() => buildPacks(contentDir, outDir)).toThrow('contentLanguage');
  });

  it('rejects unknown files', () => {
    writeFileSync(join(contentDir, 'seed', LESSON_ID, 'notes.txt'), 'hello');

    expect(() => buildPacks(contentDir, outDir)).toThrow('unsupported file notes.txt');
  });

  describe('scenes', () => {
    const sceneDir = () => join(contentDir, 'scenes', 'forest');

    function writeForest(scene: Scene = buildScene()): void {
      writeJson(join(sceneDir(), 'scene.json'), scene);
      writeFileSync(join(sceneDir(), 'background.webp'), Buffer.alloc(10));
      writeFileSync(join(sceneDir(), 'bird.webp'), Buffer.alloc(5));
    }

    beforeEach(() => {
      const catalogFile = join(contentDir, 'catalog.json');
      const catalog = readJson(catalogFile) as ReturnType<typeof buildCatalog>;
      catalog.islands[0]!.scene = { sceneId: 'forest', version: 2 };
      writeJson(catalogFile, catalog);
    });

    it('writes the scene, its pictures and their sizes', () => {
      writeForest();
      const result = buildPacks(contentDir, outDir);
      const target = join(outDir, 'scenes', 'forest', 'v2');

      expect(result).toEqual({ lessons: 1, scenes: 1, files: 7 });
      expect(readJson(join(target, 'scene.json'))).toEqual(buildScene());
      expect(existsSync(join(target, 'bird.webp'))).toBe(true);
      expect(readJson(join(target, 'files.json'))).toEqual({
        files: [
          { path: 'scene.json', bytes: statSync(join(target, 'scene.json')).size },
          { path: 'background.webp', bytes: 10 },
          { path: 'bird.webp', bytes: 5 },
        ],
      });
    });

    it('refuses a scene without a folder', () => {
      expect(() => buildPacks(contentDir, outDir)).toThrow('missing scenes/forest/scene.json');
    });

    it('refuses a missing picture', () => {
      writeForest();
      rmSync(join(sceneDir(), 'bird.webp'));
      expect(() => buildPacks(contentDir, outDir)).toThrow('missing picture bird.webp');
    });

    it('refuses an unused file', () => {
      writeForest();
      writeFileSync(join(sceneDir(), 'old.webp'), Buffer.alloc(1));
      expect(() => buildPacks(contentDir, outDir)).toThrow('unused file old.webp');
    });

    it('refuses pictures over 200 KB together', () => {
      writeForest();
      writeFileSync(join(sceneDir(), 'background.webp'), Buffer.alloc(200 * 1024));
      expect(() => buildPacks(contentDir, outDir)).toThrow('over 200 KB');
    });

    it('refuses a scene stored under another name', () => {
      writeForest(buildScene({ sceneId: 'farm' }));
      expect(() => buildPacks(contentDir, outDir)).toThrow('scene.json has sceneId farm');
    });

    it('refuses two versions of one scene', () => {
      writeForest();
      const catalogFile = join(contentDir, 'catalog.json');
      const catalog = readJson(catalogFile) as ReturnType<typeof buildCatalog>;
      catalog.islands[0]!.levels[0]!.lessons[0]!.scene = { sceneId: 'forest', version: 1 };
      writeJson(catalogFile, catalog);
      expect(() => buildPacks(contentDir, outDir)).toThrow('the catalog names v2 and v1');
    });
  });

  it('removes old output', () => {
    writeJson(join(outDir, 'old', 'x.json'), {});

    buildPacks(contentDir, outDir);

    expect(existsSync(join(outDir, 'old'))).toBe(false);
  });
});
