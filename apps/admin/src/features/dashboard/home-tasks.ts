import { nextStep, type Viewer } from '../lessons/lesson-next-step';
import type { LessonListItem } from '../lessons/lessons-api';

export type IslandCoverage = {
  slug: string;
  name: LessonListItem['islandName'];
  live: number;
  total: number;
};

export function lessonsToReview(lessons: LessonListItem[], viewer: Viewer): LessonListItem[] {
  return lessons.filter((lesson) => nextStep(lesson, viewer) === 'review');
}

/** Only one's own drafts, also for an admin who could edit everybody's. */
export function draftsToFinish(lessons: LessonListItem[], viewer: Viewer): LessonListItem[] {
  return lessons.filter(
    (lesson) => lesson.latestAuthorId === viewer.staffId && nextStep(lesson, viewer) === 'continue',
  );
}

export function coverageByIsland(lessons: LessonListItem[]): IslandCoverage[] {
  const islands = new Map<string, IslandCoverage>();
  for (const { islandSlug: slug, islandName: name, currentPublishedVersion } of lessons) {
    const island = islands.get(slug) ?? { slug, name, live: 0, total: 0 };
    island.total += 1;
    if (currentPublishedVersion) island.live += 1;
    islands.set(slug, island);
  }
  return [...islands.values()];
}
