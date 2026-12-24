import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';

type DialogSize = 'normal' | 'wide';

type DialogProps = {
  title: string;
  size?: DialogSize;
  onClose: () => void;
  children: ReactNode;
};

const WIDTH_CLASSES: Record<DialogSize, string> = {
  normal: 'w-[min(30rem,92vw)]',
  wide: 'w-[min(64rem,92vw)]',
};

/** Open while mounted. The browser traps the focus; it goes back to the opener on close. */
export function Dialog({ title, size = 'normal', onClose, children }: DialogProps) {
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
      className={`m-auto rounded-[var(--radius-card)] bg-card p-6 text-ink shadow-soft backdrop:bg-ink/40 ${WIDTH_CLASSES[size]}`}
    >
      <h2 id={headingId} className="mb-3 font-heading text-xl font-semibold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
