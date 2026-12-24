import type { ActivityType } from '@dreamylearn/lesson-schema';

import { FORMAT_PICTURES } from './format-pictures';

export function FormatPicture({ type }: { type: ActivityType }) {
  return (
    <svg
      viewBox="0 0 48 32"
      width={72}
      height={48}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {FORMAT_PICTURES[type]}
    </svg>
  );
}
