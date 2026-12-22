import type { ReactNode } from 'react';

export type SpeechBubbleProps = {
  children: ReactNode;
  /** For example a round Listen button. */
  action?: ReactNode;
  className?: string;
};

/** A card with a pointer to the speaker on its left. */
export function SpeechBubble({ children, action, className = '' }: SpeechBubbleProps) {
  return (
    <div
      className={`relative flex items-center gap-3 rounded-[28px] border-2 border-border bg-card py-3 pl-5 pr-3 short:py-1.5 ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute -left-[11px] bottom-6 size-[18px] rotate-45 border-b-2 border-l-2 border-border bg-card short:bottom-4"
      />
      <div className="flex-1">{children}</div>
      {action}
    </div>
  );
}
