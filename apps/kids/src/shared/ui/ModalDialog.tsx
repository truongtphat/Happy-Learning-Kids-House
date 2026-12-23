import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react';

export type ModalDialogProps = {
  titleId: string;
  textId?: string;
  /** Escape: the choice that changes nothing. */
  onDismiss: () => void;
  children: ReactNode;
};

/** A question in front of the screen. Focus stays inside it and returns to where it was. */
export function ModalDialog({ titleId, textId, onDismiss, children }: ModalDialogProps) {
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openedBy = document.activeElement;
    dialog.current?.querySelector('button')?.focus();
    return () => {
      if (openedBy instanceof HTMLElement) openedBy.focus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') onDismiss();
    if (event.key !== 'Tab') return;
    const buttons = [...event.currentTarget.querySelectorAll('button')];
    const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink/40 p-4">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        onKeyDown={handleKeyDown}
        className="flex w-full max-w-lg flex-col items-center gap-4 rounded-[36px] bg-card p-7 text-center shadow-soft"
      >
        {children}
      </div>
    </div>
  );
}
