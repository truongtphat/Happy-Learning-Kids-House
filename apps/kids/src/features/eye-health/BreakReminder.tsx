import { Button, Icon } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { QuietDialog } from '../../shared/ui/QuietDialog';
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
  const { breakDue, finishBreak } = useBreakReminder();
  return breakDue ? <BreakDialog onDone={finishBreak} /> : null;
}

function BreakDialog({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  return (
    <QuietDialog
      pose="sleep"
      nunuLabel={t('break.nunuLabel')}
      title={t('break.title')}
      titleId="break-title"
      message={t('break.message')}
    >
      <BreakCountdown onDone={onDone} />
    </QuietDialog>
  );
}
