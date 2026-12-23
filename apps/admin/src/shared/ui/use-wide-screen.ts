import { useSyncExternalStore } from 'react';

// The same width as the editor's columns (`min-[1200px]:`).
const WIDE_SCREEN = '(min-width: 1200px)';

function subscribe(listener: () => void): () => void {
  const query = window.matchMedia?.(WIDE_SCREEN);
  query?.addEventListener('change', listener);
  return () => query?.removeEventListener('change', listener);
}

export function useWideScreen(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(WIDE_SCREEN).matches ?? false);
}
