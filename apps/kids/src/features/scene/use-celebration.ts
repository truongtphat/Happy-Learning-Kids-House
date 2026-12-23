import { useEffect, useState } from 'react';

/** The longest movement with its latest start; the cheer is removed after it. */
export const CELEBRATION_MS = 4400;

/** True from a right answer until the movements end, and false at once on Next. */
export function useCelebration(isCorrect: boolean, activityId: string | undefined): boolean {
  const [finishedId, setFinishedId] = useState<string>();

  useEffect(() => {
    if (!isCorrect) return;
    const timer = setTimeout(() => setFinishedId(activityId), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [isCorrect, activityId]);

  return isCorrect && finishedId !== activityId;
}
