import { type RefObject, useEffect } from 'react';

/** For a dialog with at most one button: Tab goes to that button, never to the screen behind. */
export function useKeepFocusInside(dialog: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const before = document.activeElement;
    dialog.current?.focus();

    // On the document, because a tap next to the card moves the focus out of the dialog.
    function handleTab(event: KeyboardEvent) {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      (dialog.current?.querySelector('button') ?? dialog.current)?.focus();
    }
    document.addEventListener('keydown', handleTab, { capture: true });
    return () => {
      document.removeEventListener('keydown', handleTab, { capture: true });
      if (before instanceof HTMLElement) before.focus();
    };
  }, [dialog]);
}
