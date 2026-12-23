import { type Scene, sceneImages, type SceneRef, validateScene } from '@dreamylearn/lesson-schema';

import { loadJson } from './load-pack';
import { cachedFetch } from './pack-cache';
import { sceneFileUrl } from './pack-urls';

/** A scene is decoration: any problem gives undefined and the lesson keeps its plain screen. */
export async function loadScene(ref: SceneRef): Promise<Scene | undefined> {
  try {
    const result = validateScene(await loadJson(sceneFileUrl(ref, 'scene.json'), 'cache-first'));
    return result.ok && result.value.sceneId === ref.sceneId ? result.value : undefined;
  } catch {
    return undefined;
  }
}

/** Best effort, like every prefetch. */
export async function prefetchScene(ref: SceneRef): Promise<void> {
  const scene = await loadScene(ref);
  if (!scene) return;
  await Promise.all(
    sceneImages(scene).map((image) =>
      cachedFetch(sceneFileUrl(ref, image), 'cache-first').catch(() => undefined),
    ),
  );
}
