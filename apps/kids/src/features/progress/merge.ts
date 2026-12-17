import type { LessonProgress } from './progress-types';

// Best stars keep the maximum, and a completion is never undone.
export function mergeCompletion(
  existing: LessonProgress | undefined,
  completion: { childId: string; lessonId: string; stars: number; completedAt: string },
): LessonProgress {
  return {
    childId: completion.childId,
    lessonId: completion.lessonId,
    bestStars: Math.max(existing?.bestStars ?? 0, completion.stars),
    completedAt: existing?.completedAt ?? completion.completedAt,
    attempts: (existing?.attempts ?? 0) + 1,
  };
}
