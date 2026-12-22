import { useEffect, useState } from 'react';

import { loadCatalog } from '../../packs';
import { getAllLessonProgress } from '../../progress';
import { chooseNextLesson } from './choose-next-lesson';

/** Worked out while the lesson is played, so the end screen never has to wait for it. */
export function useNextLesson(
  islandId: string,
  currentLessonId: string,
  enabled: boolean,
): string | undefined {
  const [nextLessonId, setNextLessonId] = useState<string>();

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    Promise.all([loadCatalog(), getAllLessonProgress()])
      .then(([catalog, progress]) => {
        const completed = new Set(
          progress.filter((entry) => entry.completedAt).map((entry) => entry.lessonId),
        );
        const next = chooseNextLesson(catalog, islandId, currentLessonId, (id) =>
          completed.has(id),
        );
        if (mounted) setNextLessonId(next?.lessonId);
      })
      // Without the catalog or the progress there is still the way back to the island.
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [islandId, currentLessonId, enabled]);

  return nextLessonId;
}
