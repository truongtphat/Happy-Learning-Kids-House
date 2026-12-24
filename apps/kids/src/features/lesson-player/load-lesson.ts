import {
  findLesson,
  type LessonPack,
  type LessonRef,
  sceneForLesson,
  type SceneRef,
} from '@dreamylearn/lesson-schema';

import { loadViews } from '../activities/views';
import { loadCatalog, loadLessonPack } from '../packs';

export type LoadedLesson = {
  lessonRef: LessonRef;
  pack: LessonPack;
  /** Left out: the lesson has the plain screen. */
  sceneRef?: SceneRef;
  /** Counted from 0; shifts Nunu's turns, so lessons do not all begin the same. */
  placeInLevel?: number;
};

export async function loadLessonById(lessonId: string): Promise<LoadedLesson> {
  const catalog = await loadCatalog();
  const location = findLesson(catalog, lessonId);
  if (!location) throw new Error(`unknown lesson ${lessonId}`);
  const pack = await loadLessonPack(location.lesson);
  await loadViews(pack.activities);
  return {
    lessonRef: location.lesson,
    pack,
    sceneRef: sceneForLesson(catalog, lessonId),
    placeInLevel: location.level.lessons.indexOf(location.lesson),
  };
}
