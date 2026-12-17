import type { components } from '@dreamylearn/api-client';

import type { LessonProgress } from '../progress/progress-types';

export type ServerLessonProgress = components['schemas']['LessonProgressDto'];

// Stars never decrease and a completion is never undone. Returns only the rows the server reported.
export function mergeServerProgress(
  localRows: LessonProgress[],
  serverRows: ServerLessonProgress[],
  childId: string,
): LessonProgress[] {
  const localByLesson = new Map(localRows.map((row) => [row.lessonId, row]));
  return serverRows.map((server) => {
    const local = localByLesson.get(server.lessonId);
    const completedAt = earliestCompletion(local?.completedAt, server.completedAt ?? undefined);
    return {
      childId,
      lessonId: server.lessonId,
      bestStars: Math.max(local?.bestStars ?? 0, Number(server.bestStars)),
      completedAt,
      attempts: Math.max(local?.attempts ?? 0, Number(server.attempts)),
    };
  });
}

function earliestCompletion(first: string | undefined, second: string | undefined) {
  if (!first) return second;
  if (!second) return first;
  return Date.parse(first) <= Date.parse(second) ? first : second;
}
