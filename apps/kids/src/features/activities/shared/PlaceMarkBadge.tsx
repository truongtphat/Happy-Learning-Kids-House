import { Icon } from '@dreamylearn/ui';

import type { PlaceMark } from './place-tile';

export function PlaceMarkBadge({ mark }: { mark: PlaceMark }) {
  if (mark === 'none') return null;
  return (
    <span
      aria-hidden="true"
      className={`absolute -right-2 -top-2 grid size-8 place-items-center rounded-full text-white ${
        mark === 'correct' ? 'bg-success' : 'bg-retry'
      }`}
    >
      <Icon name={mark === 'correct' ? 'check' : 'again'} size={22} />
    </span>
  );
}
