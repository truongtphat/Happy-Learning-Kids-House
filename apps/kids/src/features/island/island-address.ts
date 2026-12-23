import type { LessonPack } from '@dreamylearn/lesson-schema';

export const PATH_PARAMETER = 'path';

/** Back to the path the lesson belongs to, also when it was left before the end. */
export function islandAddress({
  island,
  contentLanguage,
}: Pick<LessonPack, 'island' | 'contentLanguage'>): string {
  const path = contentLanguage ? `?${PATH_PARAMETER}=${contentLanguage}` : '';
  return `/island/${island}${path}`;
}
