import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { toVoiceRequest, validateVoiceForm, type VoiceFormValues } from './voice-form-rules';
import { createVoice, updateVoice, type Voice } from './voices-api';

const LOCALES = ['en', 'vi'];

interface VoiceFormProps {
  voice?: Voice;
  onSaved: () => void;
  onCancel: () => void;
}

function initialValues(voice?: Voice): VoiceFormValues {
  return {
    name: voice?.name ?? '',
    locale: voice?.locale ?? 'en',
    kind: voice?.kind === 'tts' ? 'tts' : 'human',
    ttsProviderVoice: voice?.ttsProviderVoice ?? '',
    accent: voice?.accent ?? '',
  };
}

export function VoiceForm({ voice, onSaved, onCancel }: VoiceFormProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<VoiceFormValues>(() => initialValues(voice));
  const [errorKey, setErrorKey] = useState<string>();
  const [issueKey, setIssueKey] = useState<string>();
  const [saving, setSaving] = useState(false);

  function update<K extends keyof VoiceFormValues>(field: K, value: VoiceFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const issues = validateVoiceForm(values);
    setIssueKey(issues[0] ? `voices.issues.${issues[0]}` : undefined);
    setErrorKey(undefined);
    if (issues.length > 0) return;

    setSaving(true);
    // sampleUrl is not editable here; an update must send the stored value back unchanged.
    const request = toVoiceRequest(values, voice?.sampleUrl ?? null);
    const result = voice ? await updateVoice(voice.id, request) : await createVoice(request);
    setSaving(false);
    if (result.ok) onSaved();
    else setErrorKey(result.errorKey);
  }

  return (
    <form
      aria-label={voice ? t('voices.form.editTitle') : t('voices.form.newTitle')}
      className="flex flex-col gap-4 rounded-md border border-border p-4"
      onSubmit={(event) => void submit(event)}
    >
      <label className="flex flex-col gap-1">
        {t('voices.fields.name')}
        <input
          className="rounded-md border border-border p-2"
          value={values.name}
          onChange={(event) => update('name', event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1">
        {t('voices.fields.locale')}
        <select
          className="rounded-md border border-border p-2"
          value={values.locale}
          onChange={(event) => update('locale', event.target.value)}
        >
          {LOCALES.map((locale) => (
            <option key={locale} value={locale}>
              {locale}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        {t('voices.fields.kind')}
        <select
          className="rounded-md border border-border p-2"
          value={values.kind}
          onChange={(event) => update('kind', event.target.value === 'tts' ? 'tts' : 'human')}
        >
          <option value="human">{t('voices.kinds.human')}</option>
          <option value="tts">{t('voices.kinds.tts')}</option>
        </select>
      </label>
      <div className="flex flex-col gap-1">
        <label htmlFor="voice-provider-voice">{t('voices.fields.providerVoice')}</label>
        <input
          id="voice-provider-voice"
          className="rounded-md border border-border p-2"
          value={values.ttsProviderVoice}
          onChange={(event) => update('ttsProviderVoice', event.target.value)}
          disabled={values.kind === 'human'}
          aria-describedby="voice-provider-voice-help"
        />
        <span id="voice-provider-voice-help" className="text-ink-soft">
          {values.kind === 'human'
            ? t('voices.providerVoiceHelp')
            : t('voices.providerVoiceRequiredHelp')}
        </span>
      </div>
      <label className="flex flex-col gap-1">
        {t('voices.fields.accent')}
        <input
          className="rounded-md border border-border p-2"
          value={values.accent}
          onChange={(event) => update('accent', event.target.value)}
        />
      </label>

      {issueKey ? (
        <p role="alert" className="text-retry">
          {t(issueKey)}
        </p>
      ) : null}
      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey)}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? t('voices.saving') : t('voices.save')}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t('voices.cancel')}
        </Button>
      </div>
    </form>
  );
}
