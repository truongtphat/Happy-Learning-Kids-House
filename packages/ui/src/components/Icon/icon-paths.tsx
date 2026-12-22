import type { ReactNode } from 'react';

/** Drawn on a 24 × 24 grid with a rounded 2.2 stroke. */
export const ICON_PATHS = {
  play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  again: <path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4" />,
  sound: <path d="M4 10v4h3l5 4V6l-5 4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />,
  map: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />,
  home: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  sprout: <path d="M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6z" />,
  adult: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-4 3-6 7-6s7 2 7 6" />
    </>
  ),
  star: (
    <path
      d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"
      fill="currentColor"
    />
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICON_PATHS;
