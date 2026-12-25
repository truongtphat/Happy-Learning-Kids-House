import { Button } from '@dreamylearn/ui';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { CopyButton } from '../../../shared/ui/CopyButton';
import { Dialog } from '../../../shared/ui/Dialog';
import { INPUT_CLASSES } from '../../../shared/ui/input-classes';
import { Notice } from '../../../shared/ui/Notice';
import type { StaffResult } from '../../session/staff-call';
import { approvePerson, declinePerson, type Person, setAreas } from '../ai-access-api';
import { AreaPicker } from './AreaPicker';

export type RunCall = <T>(call: () => Promise<StaffResult<T>>) => Promise<StaffResult<T>>;

type PersonDialogProps = { person: Person; run: RunCall; onClose: () => void };

export function ApproveDialog({ person, run, onClose }: PersonDialogProps) {
  const { t } = useTranslation();
  const [checkWord, setCheckWord] = useState('');
  // Nothing is chosen at the start, so nobody gives more than they thought about.
  const [areas, setChosen] = useState<string[]>([]);
  return (
    <SendDialog
      title={`${t('aiAccess.people.approve')}: ${person.name ?? ''}`}
      label={t('aiAccess.people.approve')}
      canSend={checkWord.trim() !== '' && areas.length > 0}
      send={() => run(() => approvePerson(person.id, checkWord.trim(), areas))}
      onClose={onClose}
    >
      <Notice tone="warning">{t('aiAccess.people.emailNotChecked')}</Notice>
      <label className="flex flex-col gap-2">
        {t('aiAccess.people.enterCheckWord')}
        <input
          autoComplete="off"
          className={INPUT_CLASSES}
          value={checkWord}
          onChange={(event) => setCheckWord(event.target.value)}
        />
      </label>
      <AreaPicker chosen={areas} onChange={setChosen} />
    </SendDialog>
  );
}

export function DeclineDialog({ person, run, onClose }: PersonDialogProps) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  return (
    <SendDialog
      title={`${t('aiAccess.people.decline')}: ${person.name ?? ''}`}
      label={t('aiAccess.people.decline')}
      canSend={note.trim() !== ''}
      send={() => run(() => declinePerson(person.id, note.trim()))}
      onClose={onClose}
    >
      <label className="flex flex-col gap-2">
        {t('aiAccess.people.reason')}
        <textarea
          rows={3}
          maxLength={500}
          className={INPUT_CLASSES}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
    </SendDialog>
  );
}

export function AreasDialog({ person, run, onClose }: PersonDialogProps) {
  const { t } = useTranslation();
  const [areas, setChosen] = useState<string[]>(person.areas);
  return (
    <SendDialog
      title={`${t('aiAccess.people.changeAreas')}: ${person.name ?? person.email ?? ''}`}
      label={t('aiAccess.people.save')}
      canSend={areas.length > 0}
      send={() => run(() => setAreas(person.id, areas))}
      onClose={onClose}
    >
      <AreaPicker chosen={areas} onChange={setChosen} />
    </SendDialog>
  );
}

export function PasswordLinkDialog({ address, onClose }: { address: string; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog title={t('aiAccess.people.passwordLink')} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p>{t('aiAccess.people.passwordLinkExplain')}</p>
        <code className="rounded-xl bg-surface-muted px-4 py-3 break-all">{address}</code>
        <CopyButton text={address} name={t('aiAccess.people.passwordLink')} />
        <Button size="compact" className="self-end" onClick={onClose}>
          {t('aiAccess.done')}
        </Button>
      </div>
    </Dialog>
  );
}

type SendDialogProps = {
  title: string;
  label: string;
  canSend: boolean;
  send: () => Promise<StaffResult<unknown>>;
  onClose: () => void;
  children: ReactNode;
};

// Stays open with the reason when the server says no.
function SendDialog({ title, label, canSend, send, onClose, children }: SendDialogProps) {
  const { t } = useTranslation();
  const [errorKey, setErrorKey] = useState<string>();
  const [sending, setSending] = useState(false);

  async function confirm() {
    setSending(true);
    const result = await send();
    setSending(false);
    if (result.ok) onClose();
    else setErrorKey(result.errorKey);
  }

  return (
    <ConfirmDialog
      title={title}
      confirmLabel={label}
      confirmDisabled={sending || !canSend}
      onConfirm={() => void confirm()}
      onCancel={onClose}
    >
      {children}
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
    </ConfirmDialog>
  );
}
