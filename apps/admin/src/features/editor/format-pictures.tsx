import type { ActivityType } from '@dreamylearn/lesson-schema';
import type { ReactNode } from 'react';

const TILES = (
  <>
    <rect x="3" y="9" width="12" height="14" rx="3" />
    <rect x="18" y="9" width="12" height="14" rx="3" />
    <rect x="33" y="9" width="12" height="14" rx="3" />
  </>
);

/** One drawing per format, 48 × 32. The order is the one the author sees. */
export const FORMAT_PICTURES: Record<ActivityType, ReactNode> = {
  'tap-choice': (
    <>
      {TILES}
      <path d="M21 16l2.5 2.5L27 13.5" />
    </>
  ),
  'multi-choice': (
    <>
      {TILES}
      <path d="M6 16l2.5 2.5L12 13.5M36 16l2.5 2.5 3.5-5" />
    </>
  ),
  'drag-match': (
    <>
      <rect x="4" y="4" width="10" height="9" rx="2.5" />
      <rect x="4" y="19" width="10" height="9" rx="2.5" />
      <circle cx="39" cy="8.5" r="4.5" />
      <circle cx="39" cy="23.5" r="4.5" />
      <path d="M14 8.5l20.5 15M14 23.5l20.5-15" />
    </>
  ),
  sequence: (
    <>
      <rect x="4" y="18" width="8" height="9" rx="2" />
      <rect x="20" y="12" width="8" height="15" rx="2" />
      <rect x="36" y="5" width="8" height="22" rx="2" />
      <path d="M4 10L15 4M10.5 3.5L15 4l-2 4" />
    </>
  ),
  'sort-groups': (
    <>
      <path d="M4 12v12a4 4 0 0 0 4 4h9a4 4 0 0 0 4-4V12M27 12v12a4 4 0 0 0 4 4h9a4 4 0 0 0 4-4V12" />
      <circle cx="9.5" cy="21" r="2.5" />
      <circle cx="16" cy="14" r="2.5" />
      <path d="M31 19h5v5h-5zM36 10h5v5h-5z" />
    </>
  ),
  'fill-blank': (
    <>
      <path d="M3 21h9M36 21h9" />
      <rect x="16" y="9" width="16" height="13" rx="3" strokeDasharray="3 3.5" />
      <path d="M24 31v-5M21.5 28l2.5-2.5 2.5 2.5" />
    </>
  ),
  'short-answer': (
    <>
      <rect x="3" y="8" width="42" height="16" rx="4" />
      <path d="M9 16h12M26 12v8" />
    </>
  ),
  'listen-and-pick': (
    <>
      <path d="M4 13v6h4l6 5V8l-6 5zM18 12.5a5 5 0 0 1 0 7M21.5 9a10 10 0 0 1 0 14" />
      <rect x="31" y="9" width="14" height="14" rx="3" />
      <path d="M34.5 16l2.5 2.5 4.5-5" />
    </>
  ),
  'count-objects': (
    <>
      <circle cx="6" cy="10" r="3" />
      <circle cx="16" cy="10" r="3" />
      <circle cx="6" cy="22" r="3" />
      <circle cx="16" cy="22" r="3" />
      <path d="M24 13h5M24 19h5" />
      <rect x="34" y="8" width="11" height="16" rx="3" />
      <path d="M40.5 20v-8l-3 5h4.5" />
    </>
  ),
};

export const FORMATS_IN_ORDER = Object.keys(FORMAT_PICTURES) as ActivityType[];
