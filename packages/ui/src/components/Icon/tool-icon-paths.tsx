import type { ReactNode } from 'react';

/** Same grid and stroke as `ICON_PATHS`. */
export const TOOL_ICON_PATHS = {
  book: <path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14" />,
  image: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="M4 17l5-4 3 2 4-4 5 5" />
    </>
  ),
  scene: (
    <>
      <circle cx="17" cy="6.5" r="2.5" />
      <path d="M3 19c3-6 6-6 9-2 3-3 6-3 9 2zM8 13V8M5.5 8a2.5 2.5 0 0 1 5 0c0 2-5 2-5 0z" />
    </>
  ),
  redo: <path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />,
  voice: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M16 16l4 4" />
    </>
  ),
  upload: <path d="M12 16V5M7 10l5-5 5 5M5 19h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: <path d="M4 20l1-4L16 5l3 3L8 19z" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </>
  ),
  inbox: <path d="M4 13l3-8h10l3 8v6H4zM4 13h5a3 3 0 0 0 6 0h5" />,
  plug: <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  warn: <path d="M12 4l9 16H3zM12 10v4M12 17v.5" />,
  logout: <path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9" />,
} satisfies Record<string, ReactNode>;

export type ToolIconName = keyof typeof TOOL_ICON_PATHS;
