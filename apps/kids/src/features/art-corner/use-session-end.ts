import { useEffect, useState } from 'react';

import { getAccessState } from '../access';
import { isTimeUpNow } from '../time-limit';

const CHECK_EVERY_MS = 60_000;

export type SessionEnd = 'timeUp' | 'closed';

async function findSessionEnd(): Promise<SessionEnd | null> {
  if ((await getAccessState()) === 'closed') return 'closed';
  return (await isTimeUpNow()) ? 'timeUp' : null;
}

/**
 * A drawing has no end like a lesson, so the clock is looked at while the child draws.
 * `settle` finishes the stroke and saves, and only then the end is told.
 */
export function useSessionEnd(settle: () => Promise<void>): SessionEnd | null {
  const [sessionEnd, setSessionEnd] = useState<SessionEnd | null>(null);

  useEffect(() => {
    if (sessionEnd) return;
    let isMounted = true;
    let isSettling = false;
    const check = async (): Promise<void> => {
      const found = await findSessionEnd();
      if (!found || isSettling) return;
      isSettling = true;
      await settle();
      if (isMounted) setSessionEnd(found);
    };
    const timer = setInterval(() => void check().catch(() => undefined), CHECK_EVERY_MS);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [settle, sessionEnd]);

  return sessionEnd;
}
