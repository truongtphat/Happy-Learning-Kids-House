import { useEffect } from 'react';

import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { countMetric } from './count-metric';
import { loadTimeBucket } from './metric-counters';

const PREVIEW_PATH = '/preview';

let counted = false;

/** Counts one session per app load and how long the first screen took. */
export function useSessionMetrics(): void {
  useEffect(() => {
    // The preview is opened by staff from the lesson editor, not by a child.
    if (counted || window.location.pathname === PREVIEW_PATH) return;
    counted = true;
    // A tab opened in the background is slowed down by the browser, so its time says nothing.
    const loadTime = document.visibilityState === 'visible' ? performance.now() : undefined;
    void countSession(loadTime).catch(() => undefined);
  }, []);
}

// Without an account only the demo lessons are open, and nothing about them is counted.
async function countSession(loadTime: number | undefined): Promise<void> {
  if ((await getActiveChildId()) !== LOCAL_CHILD_ID) {
    countMetric({ name: 'session_start' });
    if (loadTime !== undefined) {
      countMetric({ name: 'load_time', bucket: loadTimeBucket(loadTime) });
    }
  }
  const sender = await import('./send-metrics');
  sender.startSendingMetrics();
}
