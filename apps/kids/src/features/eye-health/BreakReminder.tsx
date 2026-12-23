import { Button, Icon } from '@dreamylearn/ui';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { QuietCard } from '../../shared/ui/QuietCard';
import { BREAK_PAUSE_SECONDS } from './play-time';
import { useBreakReminder } from './use-break-reminder';
import { useKeepFocusInside } from './use-keep-focus-inside';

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
  const { breakDue, finishBreak } = useBreakReminder();
  return breakDue ? <BreakDialog onDone={finishBreak} /> : null;
}

function BreakDialog({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDivElement>(null);
  useKeepFocusInside(dialog);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-paper/85 p-4">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="break-title"
        tabIndex={-1}
        className="flex w-full justify-center outline-none"
      >
        <QuietCard
          pose="sleep"
          nunuLabel={t('break.nunuLabel')}
          title={t('break.title')}
          titleId="break-title"
          message={t('break.message')}
        >
          <BreakCountdown onDone={onDone} />
        </QuietCard>
      </div>
    </div>
  );
}
