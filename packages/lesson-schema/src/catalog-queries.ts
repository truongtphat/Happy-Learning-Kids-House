import type { Catalog, CatalogIsland, LessonRef, Level } from './catalog';
import type { IslandId } from './lesson-pack';

export type LessonLocation = { island: CatalogIsland; level: Level; lesson: LessonRef };

export function findIsland(catalog: Catalog, islandId: string): CatalogIsland | undefined {
  return catalog.islands.find((island) => island.id === islandId);
}

/** All lessons of an island in path order (levels in order, lessons in order). */
export function islandLessons(island: CatalogIsland): LessonRef[] {
  return island.levels.flatMap((level) => level.lessons);
}

export function findLesson(catalog: Catalog, lessonId: string): LessonLocation | undefined {
  for (const island of catalog.islands) {
    for (const level of island.levels) {
      const lesson = level.lessons.find((candidate) => candidate.lessonId === lessonId);
      if (lesson) return { island, level, lesson };
    }
  }
  return undefined;
}

/** The lessons after `lessonId` on the same island, at most `count` (for prefetch). */
export function nextLessons(catalog: Catalog, lessonId: string, count: number): LessonRef[] {
  const location = findLesson(catalog, lessonId);
  if (!location) return [];
  const lessons = islandLessons(location.island);
  const index = lessons.findIndex((lesson) => lesson.lessonId === lessonId);
  return lessons.slice(index + 1, index + 1 + count);
}

/** "You are here": the first lesson not finished yet; undefined when all are finished. */
export function firstUnfinishedLesson(
  island: CatalogIsland,
  isFinished: (lessonId: string) => boolean,
): LessonRef | undefined {
  return islandLessons(island).find((lesson) => !isFinished(lesson.lessonId));
}

export function liveIslandIds(catalog: Catalog): IslandId[] {
  return catalog.islands.filter((island) => island.status === 'live').map((island) => island.id);
}
