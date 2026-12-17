import { Button } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSession } from '../session/session';
import { VoiceForm } from './VoiceForm';
import { deactivateVoice, listVoices, type Voice } from './voices-api';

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

  if (state.status === 'loading') return <p role="status">{t('voices.loading')}</p>;
  if (state.status === 'failed')
    return (
      <p role="alert" className="text-retry">
        {t(state.errorKey)}
      </p>
    );

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-heading text-3xl">{t('voices.title')}</h1>
      {canEdit ? null : <p className="text-ink-soft">{t('voices.readOnlyNote')}</p>}
      {canEdit && editing.mode === 'closed' ? (
        <div>
          <Button onClick={() => setEditing({ mode: 'new' })}>{t('voices.newVoice')}</Button>
        </div>
      ) : null}
      {canEdit && editing.mode !== 'closed' ? (
        <VoiceForm
          voice={editing.mode === 'edit' ? editing.voice : undefined}
          onSaved={reload}
          onCancel={() => setEditing({ mode: 'closed' })}
        />
      ) : null}
      {actionErrorKey ? (
        <p role="alert" className="text-retry">
          {t(actionErrorKey)}
        </p>
      ) : null}

      {state.voices.length === 0 ? (
        <p className="text-ink-soft">{t('voices.empty')}</p>
      ) : (
        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="p-2">
                {t('voices.columns.name')}
              </th>
              <th scope="col" className="p-2">
                {t('voices.columns.locale')}
              </th>
              <th scope="col" className="p-2">
                {t('voices.columns.kind')}
              </th>
              <th scope="col" className="p-2">
                {t('voices.columns.accent')}
              </th>
              <th scope="col" className="p-2">
                {t('voices.columns.status')}
              </th>
              {canEdit ? (
                <th scope="col" className="p-2">
                  {t('voices.columns.actions')}
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {state.voices.map((voice) => (
              <tr key={voice.id} className="border-b border-border">
                <td className="p-2">{voice.name}</td>
                <td className="p-2">{voice.locale}</td>
                <td className="p-2">{t(`voices.kinds.${voice.kind}`)}</td>
                <td className="p-2">{voice.accent ?? ''}</td>
                <td className="p-2">{voice.active ? t('voices.active') : t('voices.inactive')}</td>
                {canEdit ? (
                  <td className="flex gap-2 p-2">
                    <Button
                      variant="secondary"
                      aria-label={t('voices.editNamed', { name: voice.name })}
                      onClick={() => setEditing({ mode: 'edit', voice })}
                    >
                      {t('voices.edit')}
                    </Button>
                    {voice.active ? (
                      <Button
                        variant="ghost"
                        aria-label={t('voices.deactivateNamed', { name: voice.name })}
                        onClick={() => void deactivate(voice)}
                      >
                        {t('voices.deactivate')}
                      </Button>
                    ) : null}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
