import type { LessonListItem } from './lessons-api';

/** For tests. */
export function lessonListItem(changes: Partial<LessonListItem> = {}): LessonListItem {
  return {
    id: 'lesson-1',
    slug: 'counting-to-ten',
    levelId: 'level-1',
    title: { en: 'Counting to ten', vi: 'Đếm đến mười' },
    currentPublishedVersion: 2,
    latestVersion: 3,
    latestStatus: 'in_review',
    latestAuthorId: 'someone-else',
    islandSlug: 'math',
    islandName: { en: 'Math Island', vi: 'Đảo Toán' },
    levelTitle: { en: 'Counting', vi: 'Đếm số' },
    islandSort: 2,
    levelSort: 1,
    lessonSort: 1,
    contentLanguage: null,
    latestMadeWith: null,
    ...changes,
  };
}
