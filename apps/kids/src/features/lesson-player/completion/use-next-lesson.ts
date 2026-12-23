import type { Catalog } from '@dreamylearn/lesson-schema';
import { useEffect, useState } from 'react';

import { getActivePath, pathLessons, unfinishedInPath } from '../../my-path';
import { chooseNextLesson } from '../../next-lesson';
import { loadCatalog } from '../../packs';
import { getAllLessonProgress, type LessonProgress } from '../../progress';

type NextLessonOptions = {
  enabled: boolean;
  /** Stay in the child's own path instead of the island. */
  inPath: boolean;
};

/** Worked out while the lesson is played, so the end screen never has to wait for it. */
export function useNextLesson(
  islandId: string,
  currentLessonId: string,
  { enabled, inPath }: NextLessonOptions,
): string | undefined {
  const [nextLessonId, setNextLessonId] = useState<string>();

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    Promise.all([loadCatalog(), getAllLessonProgress()])
      .then(async ([catalog, rows]) => {
        const progress = Object.fromEntries(rows.map((row) => [row.lessonId, row]));
        const next = inPath
          ? await nextInPath(catalog, progress, currentLessonId)
          : chooseNextLesson(catalog, islandId, currentLessonId, (id) =>
              Boolean(progress[id]?.completedAt),
            );
        if (mounted) setNextLessonId(next?.lessonId);
      })
      // Without the catalog or the progress there is still the way back.
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [islandId, currentLessonId, enabled, inPath]);

  return nextLessonId;
}

async function nextInPath(
  catalog: Catalog,
  progress: Record<string, LessonProgress>,
  currentLessonId: string,
) {
  const lessons = pathLessons(catalog, (await getActivePath())?.lessonIds ?? []);
  return unfinishedInPath(lessons, progress, currentLessonId)[0]?.lesson;
}
