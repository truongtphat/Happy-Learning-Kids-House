import { useSyncExternalStore } from 'react';

// Four stones need a wide path; on a phone held sideways the art takes a part of the width.
const FOUR_COLUMNS = '(min-width: 40rem) and (min-height: 30rem)';
const THREE_COLUMNS = '(min-width: 22.5rem)';

export function usePathColumns(): number {
  return useSyncExternalStore(onResize, countColumns);
}

function onResize(notify: () => void): () => void {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
}

function countColumns(): number {
  if (window.matchMedia?.(FOUR_COLUMNS).matches) return 4;
  return window.matchMedia?.(THREE_COLUMNS).matches ? 3 : 2;
}
