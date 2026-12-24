import { Icon } from '@dreamylearn/ui';

import type { PlaceMark } from './place-tile';

type PlaceMarkBadgeProps = {
  mark: PlaceMark;
  /** For low tiles: smaller and further out, so it does not cover the answer. */
  small?: boolean;
};

export function PlaceMarkBadge({ mark, small = false }: PlaceMarkBadgeProps) {
  if (mark === 'none') return null;
  return (
    <span
      aria-hidden="true"
      className={`absolute grid place-items-center rounded-full text-white ${
        small ? '-right-2 -top-3 size-6' : '-right-2 -top-2 size-8'
      } ${mark === 'correct' ? 'bg-success' : 'bg-retry'}`}
    >
      <Icon name={mark === 'correct' ? 'check' : 'again'} size={small ? 16 : 22} />
    </span>
  );
}
