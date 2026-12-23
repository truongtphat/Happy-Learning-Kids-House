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
  medium: 'text-[clamp(1.625rem,min(7cqw,12cqh),3.5rem)]',
  large: 'text-[clamp(2.375rem,min(10cqw,16cqh),4.5rem)]',
} as const;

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
  textSize = !icon && label.length <= LARGE_LABEL_LENGTH ? 'large' : 'normal',
}: ChoiceTileProps) {
  const mark = STATE_MARKS[state];
  return (
    <button
      type="button"
      aria-pressed={state === 'selected'}
      disabled={disabled}
      onClick={onSelect}
      className={`relative flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl border-3 border-b-[7px] p-2 text-center font-heading leading-tight text-ink transition-transform active:translate-y-[3px] motion-reduce:transition-none motion-reduce:active:translate-y-0 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary md:p-3 ${
        fill ? 'min-w-14' : 'min-w-24'
      } ${TEXT_SIZES[textSize]} ${STATE_CLASSES[state]}`}
    >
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
