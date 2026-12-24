import { type Catalog, findLesson, type LessonLocation } from '@dreamylearn/lesson-schema';

import { needsNewerApp } from '../packs';
import type { LessonProgress } from '../progress';

type Progress = Record<string, LessonProgress>;

/** The lessons of a path that can be played now, in the adult's order. */
export function pathLessons(catalog: Catalog, lessonIds: readonly string[]): LessonLocation[] {
  return lessonIds
    .map((lessonId) => findLesson(catalog, lessonId))
    .filter((location) => location !== undefined)
    .filter(({ island }) => island.status === 'live');
}

/** What to play next in the path. A lesson that has just been finished can be left out. */
export function unfinishedInPath(
  lessons: readonly LessonLocation[],
  progress: Progress,
  justFinishedId?: string,
): LessonLocation[] {
  return lessons.filter(
    ({ lesson: { lessonId } }) => lessonId !== justFinishedId && !progress[lessonId]?.completedAt,
  );
}

/** The first lesson that does not wait for a newer app. */
export function playableFirst(lessons: readonly LessonLocation[]): LessonLocation | undefined {
  return lessons.find(({ lesson }) => !needsNewerApp(lesson.lessonId));
}

export function pathStars(lessons: readonly LessonLocation[], progress: Progress): number {
  return lessons.reduce((sum, { lesson }) => sum + (progress[lesson.lessonId]?.bestStars ?? 0), 0);
}
