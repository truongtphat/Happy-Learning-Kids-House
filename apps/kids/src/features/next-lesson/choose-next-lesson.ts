import {
  type Catalog,
  findIsland,
  firstUnfinishedLesson,
  type LessonRef,
  nextLessons,
  pathOfLesson,
} from '@dreamylearn/lesson-schema';

import { needsNewerApp } from '../packs';

/** The first other unfinished lesson of the same path; when all are finished, the one after this. */
export function chooseNextLesson(
  catalog: Catalog,
  islandId: string,
  currentLessonId: string,
  isCompleted: (lessonId: string) => boolean,
): LessonRef | undefined {
  const island = findIsland(catalog, islandId);
  if (island?.status !== 'live') return undefined;
  const path = pathOfLesson(island, currentLessonId) ?? island;
  return (
    firstUnfinishedLesson(
      path,
      (lessonId) => lessonId === currentLessonId || isCompleted(lessonId),
    ) ??
    nextLessons(catalog, currentLessonId, Infinity).find(({ lessonId }) => !needsNewerApp(lessonId))
  );
}
