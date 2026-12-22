import { Button, Icon } from '@dreamylearn/ui';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { NunuPicture } from '../../shared/ui/NunuPicture';

export type LeaveQuestionProps = { onStay: () => void; onLeave: () => void };

/** Asked once on Back, so a stray tap never ends a lesson. */
export function LeaveQuestion({ onStay, onLeave }: LeaveQuestionProps) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openedBy = document.activeElement;
    dialog.current?.querySelector('button')?.focus();
    return () => {
      if (openedBy instanceof HTMLElement) openedBy.focus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') onStay();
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
        aria-labelledby="leave-title"
        aria-describedby="leave-text"
        onKeyDown={handleKeyDown}
        className="flex w-full max-w-lg flex-col items-center gap-4 rounded-[36px] bg-card p-7 text-center shadow-soft"
      >
        <NunuPicture pose="stand" label="" className="h-36 w-auto short:h-24" />
        <h2 id="leave-title" className="font-heading text-3xl">
          {t('lesson.leaveTitle')}
        </h2>
        <p id="leave-text">{t('lesson.leaveText')}</p>
        <Button size="lg" icon={<Icon name="play" />} className="w-full" onClick={onStay}>
          {t('lesson.stay')}
        </Button>
        <Button variant="secondary" className="w-full" onClick={onLeave}>
          {t('lesson.leave')}
        </Button>
      </div>
    </div>
  );
}
