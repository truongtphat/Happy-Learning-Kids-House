import {
  type ContentLanguage,
  islandLessons,
  type IslandPath,
  pathOfLesson,
} from '@dreamylearn/lesson-schema';

import { lastFinishedLesson } from '../next-lesson';
import type { LessonProgress } from '../progress';

/** Language Island teaches English unless a path names another language. */
export function pathLanguage(path: IslandPath): ContentLanguage {
  return path.contentLanguage ?? 'en';
}

/** The path that was asked for, else the one played last, else the first. */
export function choosePath(
  paths: IslandPath[],
  asked: string | null,
  progress: Record<string, LessonProgress>,
): IslandPath | undefined {
  const wanted = asked ? paths.find((path) => pathLanguage(path) === asked) : undefined;
  if (wanted) return wanted;
  const lessonIds = new Set(paths.flatMap(islandLessons).map((lesson) => lesson.lessonId));
  const last = lastFinishedLesson(progress, (lessonId) => lessonIds.has(lessonId));
  return (last ? paths.find((path) => pathOfLesson(path, last)) : undefined) ?? paths[0];
}
