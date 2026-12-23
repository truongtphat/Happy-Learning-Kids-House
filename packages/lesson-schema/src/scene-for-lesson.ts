import type { Catalog } from './catalog';
import { findLesson } from './catalog-queries';
import type { SceneRef } from './scene';

/** The lesson's own scene, else its island's; undefined means the plain screen. */
export function sceneForLesson(catalog: Catalog, lessonId: string): SceneRef | undefined {
  const location = findLesson(catalog, lessonId);
  return location?.lesson.scene ?? location?.island.scene;
}
