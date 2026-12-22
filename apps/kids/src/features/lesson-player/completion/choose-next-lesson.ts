import {
  type Catalog,
  findIsland,
  firstUnfinishedLesson,
  type LessonRef,
  nextLessons,
} from '@dreamylearn/lesson-schema';

/** The first other unfinished lesson of the island; when all are finished, the one after this. */
export function chooseNextLesson(
  catalog: Catalog,
  islandId: string,
  currentLessonId: string,
  isCompleted: (lessonId: string) => boolean,
): LessonRef | undefined {
  const island = findIsland(catalog, islandId);
  if (island?.status !== 'live') return undefined;
  return (
    firstUnfinishedLesson(
      island,
      (lessonId) => lessonId === currentLessonId || isCompleted(lessonId),
    ) ?? nextLessons(catalog, currentLessonId, 1)[0]
  );
}
