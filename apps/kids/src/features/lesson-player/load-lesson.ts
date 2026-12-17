import { findLesson, type LessonPack, type LessonRef } from '@dreamylearn/lesson-schema';

import { loadCatalog, loadLessonPack } from '../packs';

export type LoadedLesson = { lessonRef: LessonRef; pack: LessonPack };

export async function loadLessonById(lessonId: string): Promise<LoadedLesson> {
  const location = findLesson(await loadCatalog(), lessonId);
  if (!location) throw new Error(`unknown lesson ${lessonId}`);
  return { lessonRef: location.lesson, pack: await loadLessonPack(location.lesson) };
}
