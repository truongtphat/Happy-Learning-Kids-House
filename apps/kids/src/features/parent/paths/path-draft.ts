/** The same limits as the API. */
export const MAX_LESSONS = 30;
export const MAX_PATHS = 20;
export const MAX_TITLE_LENGTH = 40;

const MIX_HINT_FROM = 5;

export type MoveStep = -1 | 1;

export function addLesson(lessonIds: string[], lessonId: string): string[] {
  if (lessonIds.length >= MAX_LESSONS || lessonIds.includes(lessonId)) return lessonIds;
  return [...lessonIds, lessonId];
}

export function removeLesson(lessonIds: string[], lessonId: string): string[] {
  return lessonIds.filter((candidate) => candidate !== lessonId);
}

/** Unchanged when the lesson is already at that end. */
export function moveLesson(lessonIds: string[], lessonId: string, step: MoveStep): string[] {
  const from = lessonIds.indexOf(lessonId);
  const to = from + step;
  if (from < 0 || to < 0 || to >= lessonIds.length) return lessonIds;
  const moved = removeLesson(lessonIds, lessonId);
  moved.splice(to, 0, lessonId);
  return moved;
}

/** A path of several lessons from one subject could use some variety. */
export function needsMixHint(
  lessonIds: string[],
  subjectOf: (lessonId: string) => string | undefined,
): boolean {
  return lessonIds.length >= MIX_HINT_FROM && new Set(lessonIds.map(subjectOf)).size === 1;
}

export function sameOrder(first: string[], second: string[]): boolean {
  return first.length === second.length && first.every((id, index) => id === second[index]);
}
