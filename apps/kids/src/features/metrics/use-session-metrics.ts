import { useEffect } from 'react';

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
    countMetric({ name: 'session_start' });
    // A tab opened in the background is slowed down by the browser, so its time says nothing.
    if (document.visibilityState === 'visible') {
      countMetric({ name: 'load_time', bucket: loadTimeBucket(performance.now()) });
    }
    void import('./send-metrics').then((sender) => sender.startSendingMetrics());
  }, []);
}
