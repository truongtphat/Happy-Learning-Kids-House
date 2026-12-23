import { Button, ToolIcon } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Dialog } from '../../shared/ui/Dialog';
import { Notice } from '../../shared/ui/Notice';
import { useSession } from '../session/session';
import { VoiceForm } from './VoiceForm';
import { deactivateVoice, listVoices, type Voice } from './voices-api';
import { VoiceTable } from './VoiceTable';

type Loadable =
  | { status: 'loading' }
  | { status: 'ready'; voices: Voice[] }
  | { status: 'failed'; errorKey: string };
type Editing = { mode: 'closed' } | { mode: 'new' } | { mode: 'edit'; voice: Voice };

// Only admins edit voices; authors and reviewers see the same table read-only.
export function VoiceListScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const canEdit = session.status === 'signedIn' && session.role === 'admin';
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<Loadable>({ status: 'loading' });
  const [editing, setEditing] = useState<Editing>({ mode: 'closed' });
  const [actionErrorKey, setActionErrorKey] = useState<string>();

  useEffect(() => {
    let active = true;
    void listVoices().then((result) => {
      if (!active) return;
      setState(
        result.ok
          ? { status: 'ready', voices: result.data }
          : { status: 'failed', errorKey: result.errorKey },
      );
    });
    return () => {
      active = false;
    };
  }, [revision]);

  function reload() {
    setEditing({ mode: 'closed' });
    setRevision((value) => value + 1);
  }

  async function deactivate(voice: Voice) {
    setActionErrorKey(undefined);
    const result = await deactivateVoice(voice.id);
    if (result.ok) reload();
    else setActionErrorKey(result.errorKey);
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold">{t('voices.title')}</h1>
        {canEdit && state.status === 'ready' ? (
          <Button
            size="compact"
            icon={<ToolIcon name="plus" size={20} />}
            onClick={() => setEditing({ mode: 'new' })}
          >
            {t('voices.newVoice')}
          </Button>
        ) : null}
      </div>
      {canEdit ? null : <p className="text-ink-soft">{t('voices.readOnlyNote')}</p>}
      {state.status === 'loading' ? <p role="status">{t('voices.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {actionErrorKey ? <Notice tone="error">{t(actionErrorKey)}</Notice> : null}
      {state.status === 'ready' && state.voices.length === 0 ? (
        <p className="text-ink-soft">{t('voices.empty')}</p>
      ) : null}
      {state.status === 'ready' && state.voices.length > 0 ? (
        <VoiceTable
          voices={state.voices}
          canEdit={canEdit}
          onEdit={(voice) => setEditing({ mode: 'edit', voice })}
          onDeactivate={(voice) => void deactivate(voice)}
        />
      ) : null}
      {canEdit && editing.mode !== 'closed' ? (
        <Dialog
          title={t(editing.mode === 'new' ? 'voices.form.newTitle' : 'voices.form.editTitle')}
          onClose={() => setEditing({ mode: 'closed' })}
        >
          <VoiceForm
            voice={editing.mode === 'edit' ? editing.voice : undefined}
            onSaved={reload}
            onCancel={() => setEditing({ mode: 'closed' })}
          />
        </Dialog>
      ) : null}
    </div>
  );
}
