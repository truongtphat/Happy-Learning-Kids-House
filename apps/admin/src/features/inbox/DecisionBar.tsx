import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { acceptLabelKey, type ProposalEffect } from './proposal-effect';

const MAX_NOTE_LENGTH = 500;

type DecisionBarProps = {
  effect: ProposalEffect;
  busy: boolean;
  canAccept: boolean;
  /** Then accepting asks once more. */
  hasNewerState: boolean;
  onAccept: () => void;
  onDecline: (note: string) => void;
};

/** One proposal at a time, on purpose: there is no way to accept several at once. */
export function DecisionBar(props: DecisionBarProps) {
  const { effect, busy, canAccept, hasNewerState, onAccept, onDecline } = props;
  const { t } = useTranslation();
  const [asking, setAsking] = useState<'newer' | 'decline'>();
  const acceptLabel = t(acceptLabelKey(effect));

  return (
    <section
      aria-label={t('inbox.decision')}
      className="sticky bottom-0 flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4"
    >
      <Button
        size="compact"
        disabled={busy || !canAccept}
        onClick={() => (hasNewerState ? setAsking('newer') : onAccept())}
      >
        {acceptLabel}
      </Button>
      <Button
        size="compact"
        variant="secondary"
        disabled={busy}
        onClick={() => setAsking('decline')}
      >
        {t('inbox.decline')}
      </Button>
      <p className="min-w-0 flex-1 basis-72 text-ink-soft">
        {t(`inbox.whatHappens.${effect}`, { defaultValue: '' })}
      </p>
      {asking === 'newer' ? (
        <ConfirmDialog
          title={t('inbox.newerTitle')}
          confirmLabel={acceptLabel}
          onConfirm={() => {
            setAsking(undefined);
            onAccept();
          }}
          onCancel={() => setAsking(undefined)}
        >
          <p>{t('inbox.newer')}</p>
        </ConfirmDialog>
      ) : null}
      {asking === 'decline' ? (
        <DeclineDialog
          onDecline={(note) => {
            setAsking(undefined);
            onDecline(note);
          }}
          onCancel={() => setAsking(undefined)}
        />
      ) : null}
    </section>
  );
}

type DeclineDialogProps = { onDecline: (note: string) => void; onCancel: () => void };

function DeclineDialog({ onDecline, onCancel }: DeclineDialogProps) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  return (
    <ConfirmDialog
      title={t('inbox.declineTitle')}
      confirmLabel={t('inbox.decline')}
      confirmDisabled={note.trim() === ''}
      onConfirm={() => onDecline(note.trim())}
      onCancel={onCancel}
    >
      <label className="flex flex-col gap-2">
        {t('inbox.declineReason')}
        <textarea
          className={`${INPUT_CLASSES} min-h-28`}
          maxLength={MAX_NOTE_LENGTH}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
    </ConfirmDialog>
  );
}
