import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';

type DialogProps = { title: string; onClose: () => void; children: ReactNode };

/** Open while mounted. The browser traps the focus; it goes back to the opener on close. */
export function Dialog({ title, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(30rem,92vw)] rounded-[var(--radius-card)] bg-card p-6 text-ink shadow-soft backdrop:bg-ink/40"
    >
      <h2 id={headingId} className="mb-3 font-heading text-xl font-semibold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
