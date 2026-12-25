import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

import {
  type PackFile,
  type PackManifest,
  validateCatalog,
  validateLessonPack,
} from '@dreamylearn/lesson-schema';

import { hasArtCorner, writeArtCorner } from './art-corner';
import { catalogScenes, writeScene } from './scenes';

const IMAGE_EXTENSIONS = new Set(['.webp', '.avif', '.png', '.jpg', '.jpeg']);

export type BuildResult = { lessons: number; scenes: number; files: number };

type LessonRef = { lessonId: string; version: number };

/** Rebuilds outDir from scratch, so removed lessons disappear. Throws on any invalid input. */
export function buildPacks(contentDir: string, outDir: string): BuildResult {
  const catalogResult = validateCatalog(readJson(join(contentDir, 'catalog.json')));
  if (!catalogResult.ok) throw new Error(`catalog.json: ${catalogResult.errors.join('; ')}`);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  let lessons = 0;
  let files = 0;
  for (const island of catalogResult.value.islands) {
    for (const level of island.levels) {
      for (const ref of level.lessons) {
        files += writePack(
          join(contentDir, 'seed', ref.lessonId),
          join(outDir, ref.lessonId, `v${ref.version}`),
          ref,
        );
        lessons += 1;
      }
    }
  }
  const scenes = catalogScenes(catalogResult.value);
  for (const ref of scenes) files += writeScene(contentDir, outDir, ref);
  if (hasArtCorner(contentDir)) files += writeArtCorner(contentDir, outDir);
  writeFileSync(join(outDir, 'catalog.json'), JSON.stringify(catalogResult.value));
  return { lessons, scenes: scenes.length, files: files + 1 };
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function writePack(seedDir: string, packDir: string, ref: LessonRef): number {
  const lessonResult = validateLessonPack(readJson(join(seedDir, 'lesson.json')));
  if (!lessonResult.ok) {
    throw new Error(`${ref.lessonId}: ${lessonResult.errors.join('; ')}`);
  }
  if (lessonResult.value.lessonId !== ref.lessonId) {
    throw new Error(`${ref.lessonId}: lesson.json has lessonId ${lessonResult.value.lessonId}`);
  }
  mkdirSync(packDir, { recursive: true });
  const lessonJson = JSON.stringify(lessonResult.value);
  writeFileSync(join(packDir, 'lesson.json'), lessonJson);
  const files: PackFile[] = [
    { path: 'lesson.json', bytes: Buffer.byteLength(lessonJson), kind: 'lesson' },
  ];
  for (const name of readdirSync(seedDir).sort()) {
    if (name === 'lesson.json') continue;
    if (!IMAGE_EXTENSIONS.has(extname(name).toLowerCase())) {
      throw new Error(`${ref.lessonId}: unsupported file ${name}`);
    }
    const sourcePath = join(seedDir, name);
    writeFileSync(join(packDir, name), readFileSync(sourcePath));
    files.push({ path: name, bytes: statSync(sourcePath).size, kind: 'image' });
  }
  const manifest: PackManifest = {
    schemaVersion: 1,
    lessonId: ref.lessonId,
    version: ref.version,
    files,
  };
  writeFileSync(join(packDir, 'manifest.json'), JSON.stringify(manifest));
  return files.length + 1;
}
