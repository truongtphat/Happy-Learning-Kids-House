import type { ReactNode } from 'react';

import { Icon } from '../Icon/Icon';

export type BottomBarTone = 'plain' | 'correct' | 'retry';

export type BottomBarProps = {
  tone?: BottomBarTone;
  message?: ReactNode;
  detail?: ReactNode;
  action?: ReactNode;
};

const TONES = {
  plain: { bar: 'border-surface-muted bg-paper', mark: null },
  correct: {
    bar: 'border-transparent bg-success-soft',
    mark: { icon: 'check', color: 'bg-success' },
  },
  retry: { bar: 'border-transparent bg-retry-soft', mark: { icon: 'again', color: 'bg-retry' } },
} as const;

/** One fixed height, so the answers above it never move when the feedback appears. */
export function BottomBar({ tone = 'plain', message, detail, action }: BottomBarProps) {
  const { bar, mark } = TONES[tone];
  return (
    <footer
      className={`flex min-h-27 items-center border-t-2 px-4 py-3 md:px-7 short:min-h-22 short:py-2 ${bar}`}
    >
      <div className="mx-auto flex w-full max-w-[1084px] items-center justify-end gap-4">
        {/* Always present, so a screen reader announces the message when it appears. */}
        <div role="status" className={message ? 'flex flex-1 items-center gap-3' : undefined}>
          {message ? (
            <>
              {mark ? (
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-full text-white md:size-13 ${mark.color}`}
                >
                  <Icon name={mark.icon} size={30} />
                </span>
              ) : null}
              <div>
                <p className="font-heading text-[1.4rem] leading-tight md:text-[1.75rem]">
                  {message}
                </p>
                {detail ? <p className="text-xl leading-snug">{detail}</p> : null}
              </div>
            </>
          ) : null}
        </div>
        {action}
      </div>
    </footer>
  );
}
