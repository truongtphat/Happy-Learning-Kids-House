import { type Catalog, islandLessons } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { localize } from '../../../shared/i18n/localize';

// Lesson id -> title in the reader's language; ids missing from the catalog are left out.
export function lessonTitles(
  catalog: Catalog | undefined,
  language: Language,
): Map<string, string> {
  const titles = new Map<string, string>();
  for (const island of catalog?.islands ?? []) {
    for (const lesson of islandLessons(island)) {
      titles.set(lesson.lessonId, localize(lesson.title, language));
    }
  }
  return titles;
}
