import { allTexts, taughtLanguage } from '@dreamylearn/language';

import { toSearchText } from '../../shared/search-text';
import type { LessonListItem } from './lessons-api';

export const ALL = 'all';
export const STATUS_FILTERS = [ALL, 'draft', 'in_review', 'published', 'archived'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export type LessonGroup = Pick<
  LessonListItem,
  'levelId' | 'levelTitle' | 'islandSlug' | 'islandName' | 'contentLanguage'
> & { lessons: LessonListItem[] };

export function toStatusFilter(value: string | null): StatusFilter {
  return STATUS_FILTERS.find((filter) => filter === value) ?? 'all';
}

export function searchLessons(lessons: LessonListItem[], query: string): LessonListItem[] {
  const words = toSearchText(query).split(/\s+/).filter(Boolean);
  return lessons.filter(({ title }) => {
    const text = toSearchText(allTexts(title).join(' '));
    return words.every((word) => text.includes(word));
  });
}

export function filterByStatus(lessons: LessonListItem[], filter: StatusFilter): LessonListItem[] {
  return filter === 'all' ? lessons : lessons.filter((lesson) => lesson.latestStatus === filter);
}

/** What a lesson teaches: a language code, or the island of its subject. */
export function taughtBy({ islandSlug, contentLanguage }: LessonListItem): string {
  return taughtLanguage(islandSlug, contentLanguage) ?? islandSlug;
}

export function filterByTaught(lessons: LessonListItem[], taught: string): LessonListItem[] {
  return taught === ALL ? lessons : lessons.filter((lesson) => taughtBy(lesson) === taught);
}

/** Keeps the server's order: island, level, lesson. */
export function groupByLevel(lessons: LessonListItem[]): LessonGroup[] {
  const groups = new Map<string, LessonGroup>();
  for (const lesson of lessons) {
    const { levelId, levelTitle, islandSlug, islandName, contentLanguage } = lesson;
    const group = groups.get(levelId);
    if (group) group.lessons.push(lesson);
    else
      groups.set(levelId, {
        levelId,
        levelTitle,
        islandSlug,
        islandName,
        contentLanguage,
        lessons: [lesson],
      });
  }
  return [...groups.values()];
}
