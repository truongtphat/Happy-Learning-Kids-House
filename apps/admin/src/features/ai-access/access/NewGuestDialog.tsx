import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { CopyButton } from '../../../shared/ui/CopyButton';
import { Dialog } from '../../../shared/ui/Dialog';
import { INPUT_CLASSES } from '../../../shared/ui/input-classes';
import { Notice } from '../../../shared/ui/Notice';
import { addGuest } from '../ai-access-api';
import { AreaPicker } from './AreaPicker';
import { guestClaudeSettings, guestCodexCommand } from './connect-commands';
import type { RunCall } from './PersonDialogs';
import { TermsConsent } from './TermsConsent';

const DAYS = [7, 30, 90];

export function NewGuestDialog({ run, onClose }: { run: RunCall; onClose: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [days, setDays] = useState(7);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();
  const [sending, setSending] = useState(false);
  // Only here, for as long as the dialog is open.
  const [key, setKey] = useState<string>();

  async function add() {
    setSending(true);
    const result = await run(() => addGuest({ name, areas, days, acceptedTerms }));
    setSending(false);
    if (result.ok) setKey(result.data.key);
    else setErrorKey(result.errorKey);
  }

  if (key) return <KeyDialog guestKey={key} onClose={onClose} />;
  return (
    <ConfirmDialog
      title={t('aiAccess.guests.new')}
      confirmLabel={t('aiAccess.guests.make')}
      confirmDisabled={sending || name.trim() === '' || areas.length === 0 || !acceptedTerms}
      onConfirm={() => void add()}
      onCancel={onClose}
    >
      <label className="flex flex-col gap-2">
        {t('aiAccess.guests.name')}
        <input
          autoComplete="off"
          className={INPUT_CLASSES}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <AreaPicker chosen={areas} onChange={setAreas} />
      <label className="flex flex-col gap-2">
        {t('aiAccess.guests.duration')}
        <select
          className={INPUT_CLASSES}
          value={days}
          onChange={(event) => setDays(Number(event.target.value))}
        >
          {DAYS.map((count) => (
            <option key={count} value={count}>
              {t('aiAccess.guests.validFor', { count })}
            </option>
          ))}
        </select>
      </label>
      <TermsConsent
        label={t('aiAccess.guests.acceptedTerms')}
        accepted={acceptedTerms}
        onChange={setAcceptedTerms}
      />
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
    </ConfirmDialog>
  );
}

function KeyDialog({ guestKey, onClose }: { guestKey: string; onClose: () => void }) {
  const { t } = useTranslation();
  const steps = [
    t('aiAccess.guests.stepsIntro'),
    `Claude Code (.mcp.json):\n${guestClaudeSettings()}`,
    `Codex:\n${guestCodexCommand()}`,
  ].join('\n\n');
  return (
    <Dialog title={t('aiAccess.guests.keyTitle')} size="wide" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Notice tone="warning">{t('aiAccess.guests.copyNow')}</Notice>
        <code className="rounded-xl bg-surface-muted px-4 py-3 break-all">{guestKey}</code>
        <CopyButton text={guestKey} name={t('aiAccess.guests.keyTitle')} />
        <h3 className="font-bold">{t('aiAccess.guests.steps')}</h3>
        <pre className="max-h-64 overflow-auto rounded-xl bg-surface-muted px-4 py-3 whitespace-pre-wrap">
          {steps}
        </pre>
        <CopyButton text={steps} name={t('aiAccess.guests.steps')} />
        <Button size="compact" className="self-end" onClick={onClose}>
          {t('aiAccess.guests.keySaved')}
        </Button>
      </div>
    </Dialog>
  );
}
