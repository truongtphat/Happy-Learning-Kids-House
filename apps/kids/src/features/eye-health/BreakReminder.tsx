import { Button, Icon } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { NunuPicture } from '../../shared/ui/NunuPicture';
import { BREAK_PAUSE_SECONDS } from './play-time';
import { useBreakReminder } from './use-break-reminder';

function BreakCountdown({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState(BREAK_PAUSE_SECONDS);

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setInterval(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  if (secondsLeft === 0) {
    return (
      <Button size="lg" icon={<Icon name="play" />} onClick={onDone} autoFocus>
        {t('break.continue')}
      </Button>
    );
  }

  return (
    <>
      <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full bg-primary-soft"
          style={{ width: `${(1 - secondsLeft / BREAK_PAUSE_SECONDS) * 100}%` }}
        />
      </div>
      <p className="text-ink-soft">{t('break.resting')}</p>
    </>
  );
}

export function BreakReminder() {
  const { t } = useTranslation();
  const { breakDue, finishBreak } = useBreakReminder();

  if (!breakDue) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-paper/95 p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="break-title"
        className="flex max-w-lg flex-col items-center gap-6 rounded-[var(--radius-card)] bg-card p-8 text-center shadow-soft"
      >
        <NunuPicture pose="sleep" label={t('break.nunuLabel')} className="h-36 w-auto" />
        <h2 id="break-title" className="font-heading text-3xl">
          {t('break.title')}
        </h2>
        <p className="text-xl">{t('break.message')}</p>
        <BreakCountdown onDone={finishBreak} />
      </div>
    </div>
  );
}
