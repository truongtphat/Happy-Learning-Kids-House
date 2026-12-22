import { useEffect, useState } from 'react';

import { getAllLessonProgress, PROGRESS_RECEIVED_EVENT } from './progress-store';
import type { LessonProgress } from './progress-types';

export function useLessonProgress(): { progress: Record<string, LessonProgress>; ready: boolean } {
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Storage failures (e.g. no IndexedDB in private mode) must never block the map.
    const load = () =>
      getAllLessonProgress()
        .then((rows) => {
          if (active) setProgress(Object.fromEntries(rows.map((row) => [row.lessonId, row])));
        })
        .catch(() => undefined)
        .finally(() => {
          if (active) setReady(true);
        });
    const reload = () => void load();

    reload();
    window.addEventListener(PROGRESS_RECEIVED_EVENT, reload);
    return () => {
      active = false;
      window.removeEventListener(PROGRESS_RECEIVED_EVENT, reload);
    };
  }, []);

  return { progress, ready };
}
