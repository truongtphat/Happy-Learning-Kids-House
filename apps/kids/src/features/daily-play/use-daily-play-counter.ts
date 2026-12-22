import { useEffect, useRef } from 'react';

import { TICK_SECONDS } from '../eye-health/play-time';
import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { addDailySeconds } from './daily-play';
import { loadDailyPlay, saveDailyPlay } from './daily-play-storage';

export function useDailyPlayCounter(): void {
  const busyRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible' || busyRef.current) return;
      busyRef.current = true;
      void countTick()
        .catch(() => undefined)
        .finally(() => {
          busyRef.current = false;
        });
    }, TICK_SECONDS * 1000);
    return () => clearInterval(timer);
  }, []);
}

async function countTick(): Promise<void> {
  const childId = await getActiveChildId();
  if (childId === LOCAL_CHILD_ID) return;
  saveDailyPlay(childId, addDailySeconds(loadDailyPlay(childId), TICK_SECONDS));
}
