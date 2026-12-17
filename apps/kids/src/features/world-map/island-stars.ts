import { type CatalogIsland, islandLessons } from '@dreamylearn/lesson-schema';

import type { LessonProgress } from '../progress';

export function islandStars(
  island: CatalogIsland,
  progress: Record<string, LessonProgress>,
): number {
  return islandLessons(island).reduce(
    (sum, lesson) => sum + (progress[lesson.lessonId]?.bestStars ?? 0),
    0,
  );
}
