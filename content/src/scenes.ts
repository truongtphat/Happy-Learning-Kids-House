import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  type Catalog,
  type Scene,
  sceneImages,
  type SceneRef,
  validateScene,
} from '@dreamylearn/lesson-schema';

export const MAX_SCENE_PICTURE_BYTES = 200 * 1024;

/** Every scene the catalog names, each once. */
export function catalogScenes(catalog: Catalog): SceneRef[] {
  const refs = catalog.islands.flatMap((island) => [
    island.scene,
    ...island.levels.flatMap((level) => level.lessons.map((lesson) => lesson.scene)),
  ]);
  const byId = new Map<string, SceneRef>();
  for (const ref of refs) {
    if (!ref) continue;
    const known = byId.get(ref.sceneId);
    // One folder holds one version, so a second one could only be a mistake.
    if (known && known.version !== ref.version) {
      throw new Error(
        `scene ${ref.sceneId}: the catalog names v${known.version} and v${ref.version}`,
      );
    }
    byId.set(ref.sceneId, ref);
  }
  return [...byId.values()];
}

/** Reads `scenes/{sceneId}` and throws when anything in it is missing, unused, wrong or too large. */
export function readScene(contentDir: string, sceneId: string): Scene {
  const folder = join(contentDir, 'scenes', sceneId);
  const fail = (problem: string): never => {
    throw new Error(`scene ${sceneId}: ${problem}`);
  };
  if (!existsSync(join(folder, 'scene.json'))) fail(`missing scenes/${sceneId}/scene.json`);
  const result = validateScene(JSON.parse(readFileSync(join(folder, 'scene.json'), 'utf8')));
  if (!result.ok) return fail(result.errors.join('; '));
  const scene = result.value;
  if (scene.sceneId !== sceneId) fail(`scene.json has sceneId ${scene.sceneId}`);

  const images = sceneImages(scene);
  const files = readdirSync(folder).filter((name) => name !== 'scene.json');
  for (const image of images) if (!files.includes(image)) fail(`missing picture ${image}`);
  for (const file of files) if (!images.includes(file)) fail(`unused file ${file}`);
  const bytes = images.reduce((sum, image) => sum + statSync(join(folder, image)).size, 0);
  if (bytes > MAX_SCENE_PICTURE_BYTES) {
    fail(`pictures are ${Math.ceil(bytes / 1024)} KB, over ${MAX_SCENE_PICTURE_BYTES / 1024} KB`);
  }
  return scene;
}

/** Writes `packs/scenes/{sceneId}/v{n}/` and returns the number of files. */
export function writeScene(contentDir: string, outDir: string, ref: SceneRef): number {
  const scene = readScene(contentDir, ref.sceneId);
  const target = join(outDir, 'scenes', ref.sceneId, `v${ref.version}`);
  mkdirSync(target, { recursive: true });
  const contents = [
    { path: 'scene.json', data: Buffer.from(JSON.stringify(scene)) },
    ...sceneImages(scene).map((path) => ({
      path,
      data: readFileSync(join(contentDir, 'scenes', ref.sceneId, path)),
    })),
  ];
  for (const { path, data } of contents) writeFileSync(join(target, path), data);
  const files = contents.map(({ path, data }) => ({ path, bytes: data.length }));
  writeFileSync(join(target, 'files.json'), JSON.stringify({ files }));
  return files.length + 1;
}
