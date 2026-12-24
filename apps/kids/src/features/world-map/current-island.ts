import {
  type Catalog,
  type CatalogIsland,
  findLesson,
  firstUnfinishedLesson,
  islandLessons,
  type LessonRef,
} from '@dreamylearn/lesson-schema';

import { chooseNextLesson, isDoneForNow, lastFinishedLesson } from '../next-lesson';
import type { LessonProgress } from '../progress';

export type CurrentIsland = { island: CatalogIsland; nextLesson: LessonRef };

/** Where the child finished a lesson last, else the first live island, and what to play there. */
export function findCurrentIsland(
  catalog: Catalog,
  progress: Record<string, LessonProgress>,
): CurrentIsland | undefined {
  const lastId = lastFinishedLesson(
    progress,
    (lessonId) => findLesson(catalog, lessonId)?.island.status === 'live',
  );
  const island = lastId
    ? findLesson(catalog, lastId)?.island
    : catalog.islands.find(({ status }) => status === 'live');
  if (!island) return undefined;

  const isCompleted = (lessonId: string) => isDoneForNow(progress, lessonId);
  const nextLesson =
    (lastId ? chooseNextLesson(catalog, island.id, lastId, isCompleted) : undefined) ??
    firstUnfinishedLesson(island, isCompleted) ??
    islandLessons(island)[0];
  return nextLesson ? { island, nextLesson } : undefined;
}
