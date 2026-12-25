import { useEffect } from 'react';

import { setBreakGate } from '../../eye-health';
import { SessionEndCard } from '../SessionEndCard';
import { useSessionEnd } from '../use-session-end';

/** Breaks and the end of the time wait until the stroke is finished and saved. */
export function DeskEnds({ settle }: { settle: () => Promise<void> }) {
  const sessionEnd = useSessionEnd(settle);
  useEffect(() => {
    setBreakGate(settle);
    return () => setBreakGate(undefined);
  }, [settle]);

  return sessionEnd ? <SessionEndCard end={sessionEnd} /> : null;
}
