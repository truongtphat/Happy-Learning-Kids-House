import { type Language, LANGUAGES, taughtLanguage } from '@dreamylearn/language';

import type { StaffLevel } from './lessons-api';

/** What the author answers to "What does this lesson teach?". */
export type Teaching = 'subject' | Language;

export function levelsFor(levels: StaffLevel[], teaching: Teaching): StaffLevel[] {
  const wanted = teaching === 'subject' ? undefined : teaching;
  return levels.filter(
    ({ islandSlug, contentLanguage }) => taughtLanguage(islandSlug, contentLanguage) === wanted,
  );
}

/** Only languages with a level, so the form never ends in an empty list. */
export function languagesWithLevels(levels: StaffLevel[]): Language[] {
  return LANGUAGES.filter((language) => levelsFor(levels, language).length > 0);
}

export function groupByIsland(levels: StaffLevel[]): StaffLevel[][] {
  const groups = new Map<string, StaffLevel[]>();
  for (const level of levels) {
    groups.set(level.islandSlug, [...(groups.get(level.islandSlug) ?? []), level]);
  }
  return [...groups.values()];
}
