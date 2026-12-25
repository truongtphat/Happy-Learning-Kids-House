import { useRef } from 'react';

import { QuietCard, type QuietCardProps } from './QuietCard';
import { useKeepFocusInside } from './use-keep-focus-inside';

/** A quiet card over the screen behind it. */
export function QuietDialog(props: QuietCardProps & { titleId: string }) {
  const dialog = useRef<HTMLDivElement>(null);
  useKeepFocusInside(dialog);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-paper/85 p-4">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={props.titleId}
        tabIndex={-1}
        className="flex w-full justify-center outline-none"
      >
        <QuietCard {...props} />
      </div>
    </div>
  );
}
