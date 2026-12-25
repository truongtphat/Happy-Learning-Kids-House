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
  undo: <path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  redo: <path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />,
  zoomIn: <path d="M3.5 10.5a7 7 0 1 0 14 0 7 7 0 1 0-14 0M16 16l5 5M10.5 7.5v6M7.5 10.5h6" />,
  zoomOut: <path d="M3.5 10.5a7 7 0 1 0 14 0 7 7 0 1 0-14 0M16 16l5 5M7.5 10.5h6" />,
  bin: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />,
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
