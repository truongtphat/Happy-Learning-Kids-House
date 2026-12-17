import { useEffect, useState } from 'react';

import { getAllLessonProgress } from './progress-store';
import type { LessonProgress } from './progress-types';

export function useLessonProgress(): { progress: Record<string, LessonProgress>; ready: boolean } {
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Storage failures (e.g. no IndexedDB in private mode) must never block the map.
    getAllLessonProgress()
      .then((rows) => {
        if (active) setProgress(Object.fromEntries(rows.map((row) => [row.lessonId, row])));
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return { progress, ready };
}
