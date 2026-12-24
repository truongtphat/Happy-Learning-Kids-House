import type { ReactNode } from 'react';

import { Icon } from '../Icon/Icon';

export type ChoiceTileState = 'idle' | 'selected' | 'correct' | 'retry';

export type ChoiceTileProps = {
  label: string;
  labelHidden?: boolean;
  icon?: ReactNode;
  state?: ChoiceTileState;
  stateLabel?: string;
  onSelect?: () => void;
  disabled?: boolean;
  /** In a grid the columns set the width, so four short answers fit on a phone. */
  fill?: boolean;
  /** Set when several tiles can be chosen: shows a box, ticked or empty. */
  ticked?: boolean;
  /** For many tiles: lower on a phone held sideways, so two rows fit. */
  flat?: boolean;
  /** Letters and numbers are the answer itself. In a set, give every tile the same value. */
  textSize?: 'normal' | 'medium' | 'large';
};

const STATE_CLASSES = {
  idle: 'border-border bg-card',
  selected: 'border-primary bg-primary-soft',
  correct: 'border-success bg-success-soft',
  retry: 'border-retry bg-retry-soft',
} as const;

const STATE_MARKS = {
  idle: null,
  selected: null,
  correct: { icon: 'check', color: 'bg-success' },
  retry: { icon: 'again', color: 'bg-retry' },
} as const;

const TEXT_SIZES = {
  normal: 'text-[clamp(1.25rem,4cqw,1.875rem)]',
  medium: 'text-[clamp(1.375rem,min(6cqw,12cqh),3.5rem)]',
  large: 'text-[clamp(2.125rem,min(9cqw,16cqh),4.5rem)]',
} as const;

const FLAT =
  'sideways-phone:min-h-16 sideways-phone:gap-0 sideways-phone:border-b-4 sideways-phone:p-0.5';

const FLAT_BOX = 'sideways-phone:left-1 sideways-phone:top-1 sideways-phone:size-6';

const LARGE_LABEL_LENGTH = 3;

export function ChoiceTile({
  label,
  labelHidden = false,
  icon,
  state = 'idle',
  stateLabel,
  onSelect,
  disabled = false,
  fill = false,
  ticked,
  flat = false,
  textSize = !icon && label.length <= LARGE_LABEL_LENGTH ? 'large' : 'normal',
}: ChoiceTileProps) {
  const mark = STATE_MARKS[state];
  return (
    <button
      type="button"
      aria-pressed={ticked ?? state === 'selected'}
      disabled={disabled}
      onClick={onSelect}
      className={`relative flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl border-3 border-b-[7px] p-2 text-center font-heading leading-tight text-ink transition-transform active:translate-y-[3px] motion-reduce:transition-none motion-reduce:active:translate-y-0 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary md:p-3 ${
        fill ? 'min-w-14' : 'min-w-24'
      } ${flat ? FLAT : ''} ${TEXT_SIZES[textSize]} ${STATE_CLASSES[state]}`}
    >
      {ticked === undefined ? null : (
        <span
          aria-hidden="true"
          className={`absolute left-2 top-2 grid size-7 place-items-center rounded-lg border-3 ${flat ? FLAT_BOX : ''} ${ticked ? 'border-primary bg-primary text-white' : 'border-ink-soft bg-card'}`}
        >
          {ticked ? <Icon name="check" size={20} /> : null}
        </span>
      )}
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      <span className={labelHidden ? 'sr-only' : 'max-w-full break-words'}>{label}</span>
      {mark ? (
        <span
          className={`absolute -right-2 -top-2 grid size-9 place-items-center rounded-full text-white md:size-10 ${mark.color}`}
        >
          <Icon name={mark.icon} />
          {stateLabel ? <span className="sr-only">{stateLabel}</span> : null}
        </span>
      ) : null}
    </button>
  );
}
