import type { LessonListItem } from './lessons-api';

export const STATUS_FILTERS = ['all', 'draft', 'in_review', 'published', 'archived'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export type LessonGroup = Pick<
  LessonListItem,
  'levelId' | 'levelTitle' | 'islandSlug' | 'islandName'
> & { lessons: LessonListItem[] };

export function toStatusFilter(value: string | null): StatusFilter {
  return STATUS_FILTERS.find((filter) => filter === value) ?? 'all';
}

/** "Đếm đến ba" and "dem den ba" become the same text. */
export function toSearchText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
}

export function searchLessons(lessons: LessonListItem[], query: string): LessonListItem[] {
  const words = toSearchText(query).split(/\s+/).filter(Boolean);
  return lessons.filter(({ title }) => {
    const text = toSearchText(`${title.en} ${title.vi}`);
    return words.every((word) => text.includes(word));
  });
}

export function filterByStatus(lessons: LessonListItem[], filter: StatusFilter): LessonListItem[] {
  return filter === 'all' ? lessons : lessons.filter((lesson) => lesson.latestStatus === filter);
}

/** Keeps the server's order: island, level, lesson. */
export function groupByLevel(lessons: LessonListItem[]): LessonGroup[] {
  const groups = new Map<string, LessonGroup>();
  for (const lesson of lessons) {
    const { levelId, levelTitle, islandSlug, islandName } = lesson;
    const group = groups.get(levelId);
    if (group) group.lessons.push(lesson);
    else groups.set(levelId, { levelId, levelTitle, islandSlug, islandName, lessons: [lesson] });
  }
  return [...groups.values()];
}
