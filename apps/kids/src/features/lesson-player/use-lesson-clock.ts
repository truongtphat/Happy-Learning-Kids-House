import { useEffect, useState } from 'react';

import { createLessonClock, type LessonClock } from './lesson-clock';

const isVisible = (): boolean => document.visibilityState === 'visible';

export function useLessonClock(): LessonClock {
  const [clock] = useState(() => createLessonClock(() => performance.now(), isVisible));

  useEffect(() => {
    const follow = (): void => (isVisible() ? clock.resume() : clock.pause());
    document.addEventListener('visibilitychange', follow);
    return () => document.removeEventListener('visibilitychange', follow);
  }, [clock]);

  return clock;
}
