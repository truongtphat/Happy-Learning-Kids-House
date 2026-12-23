import {
  type Catalog,
  type CatalogIsland,
  findLesson,
  islandLessons,
  type LessonRef,
} from '@dreamylearn/lesson-schema';

import { chooseNextLesson } from '../next-lesson';
import type { LessonProgress } from '../progress';

export type CurrentIsland = { island: CatalogIsland; nextLesson: LessonRef };

/** Where the child finished a lesson last, else the first live island, and what to play there. */
export function findCurrentIsland(
  catalog: Catalog,
  progress: Record<string, LessonProgress>,
): CurrentIsland | undefined {
  const last = lastFinishedOnLiveIsland(catalog, progress);
  const island = last?.island ?? catalog.islands.find(({ status }) => status === 'live');
  if (!island) return undefined;

  const next = last
    ? chooseNextLesson(catalog, island.id, last.lessonId, (id) =>
        Boolean(progress[id]?.completedAt),
      )
    : undefined;
  const nextLesson = next ?? islandLessons(island)[0];
  return nextLesson ? { island, nextLesson } : undefined;
}

function lastFinishedOnLiveIsland(catalog: Catalog, progress: Record<string, LessonProgress>) {
  let last: { island: CatalogIsland; lessonId: string; completedAt: number } | undefined;
  for (const { lessonId, completedAt } of Object.values(progress)) {
    if (!completedAt) continue;
    const island = findLesson(catalog, lessonId)?.island;
    if (island?.status !== 'live') continue;
    // Parsed, because the server writes the same moment in another format than the device.
    const time = Date.parse(completedAt);
    if (!last || time > last.completedAt) last = { island, lessonId, completedAt: time };
  }
  return last;
}
