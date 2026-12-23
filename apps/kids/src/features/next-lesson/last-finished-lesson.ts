import type { LessonProgress } from '../progress';

/** The lesson finished last, among those `counts` accepts. */
export function lastFinishedLesson(
  progress: Record<string, LessonProgress>,
  counts: (lessonId: string) => boolean,
): string | undefined {
  let last: { lessonId: string; time: number } | undefined;
  for (const { lessonId, completedAt } of Object.values(progress)) {
    if (!completedAt || !counts(lessonId)) continue;
    // Parsed, because the server writes the same moment in another format than the device.
    const time = Date.parse(completedAt);
    if (!last || time > last.time) last = { lessonId, time };
  }
  return last?.lessonId;
}
