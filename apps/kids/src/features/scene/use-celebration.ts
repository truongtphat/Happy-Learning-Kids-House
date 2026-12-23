import { useEffect, useState } from 'react';

/** The longest movement with its latest start; the cheer is removed after it. */
export const CELEBRATION_MS = 4400;

/** True from a right answer until the movements end, and false at once on Next. */
export function useCelebration(isCorrect: boolean, activityId: string | undefined): boolean {
  const [celebratedId, setCelebratedId] = useState<string>();

  useEffect(() => {
    if (!isCorrect) return;
    // One frame after the answer itself, so a slow tablet shows the reaction to the tap first.
    const start = requestAnimationFrame(() => setCelebratedId(activityId));
    const end = setTimeout(() => setCelebratedId(undefined), CELEBRATION_MS);
    return () => {
      cancelAnimationFrame(start);
      clearTimeout(end);
      setCelebratedId(undefined);
    };
  }, [isCorrect, activityId]);

  return isCorrect && activityId !== undefined && celebratedId === activityId;
}
