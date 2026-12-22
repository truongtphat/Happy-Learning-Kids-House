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
};

const STATE_CLASSES = {
  idle: 'border-border bg-card',
  selected: 'border-primary bg-primary-soft',
  correct: 'border-success bg-success-soft',
  retry: 'border-retry bg-retry-soft',
} as const;

const STATE_MARKS = { idle: null, selected: null, correct: 'check', retry: 'again' } as const;

export function ChoiceTile({
  label,
  labelHidden = false,
  icon,
  state = 'idle',
  stateLabel,
  onSelect,
  disabled = false,
}: ChoiceTileProps) {
  const mark = STATE_MARKS[state];
  return (
    <button
      type="button"
      aria-pressed={state === 'selected'}
      disabled={disabled}
      onClick={onSelect}
      className={`flex min-h-24 min-w-24 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-4 p-4 font-heading text-3xl text-ink transition-transform active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ${STATE_CLASSES[state]}`}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      <span className={labelHidden ? 'sr-only' : undefined}>{label}</span>
      {mark ? <Icon name={mark} size="1em" /> : null}
      {mark && stateLabel ? <span className="sr-only">{stateLabel}</span> : null}
    </button>
  );
}
