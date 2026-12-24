import { needsNewerApp } from '../packs';
import type { LessonProgress } from '../progress';

/** Finished, or waiting for a newer app: "next" goes past both. */
export function isDoneForNow(progress: Record<string, LessonProgress>, lessonId: string): boolean {
  return Boolean(progress[lessonId]?.completedAt) || needsNewerApp(lessonId);
}
