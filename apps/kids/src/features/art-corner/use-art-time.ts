import { useEffect } from 'react';

import { setArtOpen } from '../daily-play';

/** The time on this screen counts as Art corner time, too. */
export function useArtTime(): void {
  useEffect(() => {
    setArtOpen(true);
    return () => setArtOpen(false);
  }, []);
}
