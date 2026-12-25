import type { SceneDraft } from '@dreamylearn/lesson-schema';

import { listLevels } from '../../lessons/lessons-api';
import { readSceneContent } from '../scene-content';
import { getScene, listScenes, listStaffIslands, type SceneListItem } from '../scenes-api';

export const ownScene = (scenes: readonly SceneListItem[], lessonId: string) =>
  scenes.find(({ usedBy }) => usedBy.some(({ kind, id }) => kind === 'lesson' && id === lessonId));

async function islandSceneId(levelId: string): Promise<string | null | undefined> {
  const [levels, islands] = await Promise.all([listLevels(), listStaffIslands()]);
  if (!levels.ok || !islands.ok) return undefined;
  const slug = levels.data.find(({ id }) => id === levelId)?.islandSlug;
  return islands.data.find((island) => island.slug === slug)?.sceneId;
}

/**
 * The scene behind a lesson, for the preview. It shows the newest edits of the scene, published or
 * not. The preview also works without one, so a failure only leaves it out.
 */
export async function loadSceneOfLesson(lesson: {
  id: string;
  levelId: string;
}): Promise<SceneDraft | undefined> {
  const scenes = await listScenes();
  if (!scenes.ok) return undefined;
  const sceneId = ownScene(scenes.data, lesson.id)?.id ?? (await islandSceneId(lesson.levelId));
  if (!sceneId) return undefined;
  const scene = await getScene(sceneId);
  return scene.ok ? readSceneContent(scene.data) : undefined;
}
