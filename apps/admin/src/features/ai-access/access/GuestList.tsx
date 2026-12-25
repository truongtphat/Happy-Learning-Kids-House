import { Button, ToolIcon } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { useDateFormat } from '../../../shared/i18n/use-date-format';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { Notice } from '../../../shared/ui/Notice';
import { Panel } from '../../../shared/ui/Panel';
import { usePasswordAgain } from '../../session/use-password-again';
import { endGuest, type Guest, loadGuests } from '../ai-access-api';
import { NewGuestDialog } from './NewGuestDialog';
import { useAreaNames } from './use-area-names';

export function GuestList() {
  const { t } = useTranslation();
  const passwordAgain = usePasswordAgain();
  const [state, reload] = useLoadable(loadGuests);
  const [isAdding, setIsAdding] = useState(false);
  const [ending, setEnding] = useState<Guest>();
  const [errorKey, setErrorKey] = useState<string>();

  async function end(guest: Guest) {
    setEnding(undefined);
    const result = await endGuest(guest.id);
    setErrorKey(result.ok ? undefined : result.errorKey);
    reload();
  }

  return (
    <Panel title={t('aiAccess.tabs.guests')}>
      <div className="flex flex-col gap-4">
        <p>{t('aiAccess.guests.explain')}</p>
        <Button
          size="compact"
          className="self-start"
          icon={<ToolIcon name="plus" size={20} />}
          onClick={() => setIsAdding(true)}
        >
          {t('aiAccess.guests.new')}
        </Button>
        {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
        {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
        {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
        {state.status === 'ready' ? (
          <ul>
            {state.data.map((guest) => (
              <GuestRow key={guest.id} guest={guest} onEnd={() => setEnding(guest)} />
            ))}
          </ul>
        ) : null}
      </div>
      {isAdding ? (
        <NewGuestDialog
          run={passwordAgain.run}
          onClose={() => {
            setIsAdding(false);
            reload();
          }}
        />
      ) : null}
      {ending ? (
        <ConfirmDialog
          title={`${t('aiAccess.guests.end')}: ${ending.name ?? ''}`}
          confirmLabel={t('aiAccess.guests.end')}
          onConfirm={() => void end(ending)}
          onCancel={() => setEnding(undefined)}
        >
          <p>{t('aiAccess.guests.endExplain')}</p>
        </ConfirmDialog>
      ) : null}
      {passwordAgain.dialog}
    </Panel>
  );
}

function GuestRow({ guest, onEnd }: { guest: Guest; onEnd: () => void }) {
  const { t } = useTranslation();
  const formatDate = useDateFormat();
  const areaNames = useAreaNames();
  const isExpired = new Date(guest.expiresAt) <= new Date();
  const isOver = guest.endedAt !== null || isExpired;
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border py-3">
      <div className="min-w-0 flex-1 basis-64 break-words">
        <p className="font-bold">{guest.name}</p>
        <p className="text-ink-soft">
          {isOver
            ? t(guest.endedAt ? 'aiAccess.guests.ended' : 'aiAccess.guests.expired')
            : t('aiAccess.guests.until', { date: formatDate(guest.expiresAt) })}
          {' · '}
          {guest.lastUsedAt
            ? t('aiAccess.guests.lastUsed', { date: formatDate(guest.lastUsedAt) })
            : t('aiAccess.guests.neverUsed')}
        </p>
        <p>{areaNames(guest.areas)}</p>
      </div>
      {isOver ? null : (
        <Button
          size="compact"
          variant="secondary"
          aria-label={`${t('aiAccess.guests.end')}: ${guest.name ?? ''}`}
          onClick={onEnd}
        >
          {t('aiAccess.guests.end')}
        </Button>
      )}
    </li>
  );
}
