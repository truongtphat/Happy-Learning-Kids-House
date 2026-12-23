const LESSON_LIST_PATH = '/lessons';

/** Carried by links into a lesson, so its back link returns to the same search and filter. */
export type LessonLinkState = { backTo: string };

export function lessonLinkState(search: string): LessonLinkState {
  return { backTo: `${LESSON_LIST_PATH}${search}` };
}

export function readBackTo(state: unknown): string {
  const backTo = (state as Partial<LessonLinkState> | null)?.backTo;
  return typeof backTo === 'string' && backTo.startsWith(LESSON_LIST_PATH)
    ? backTo
    : LESSON_LIST_PATH;
}
