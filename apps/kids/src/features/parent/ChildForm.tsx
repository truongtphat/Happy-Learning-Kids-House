import { Button, ChoiceTile } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { type Language, SUPPORTED_LANGUAGES } from '../../shared/i18n/i18n';
import { AVATAR_EMOJI, AVATAR_IDS, type AvatarId } from './avatars';
import { type ChildInput, type ChildProfile, createChild, updateChild } from './children-api';

const BIRTH_YEAR_SPAN = 14;

type ChildFormProps = {
  child?: ChildProfile;
  onSaved: () => void;
  onCancel: () => void;
};

export function ChildForm({ child, onSaved, onCancel }: ChildFormProps) {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: BIRTH_YEAR_SPAN }, (_, index) => currentYear - index);
  const [nickname, setNickname] = useState(child?.nickname ?? '');
  const [avatarId, setAvatarId] = useState<AvatarId>(
    (child?.avatarId as AvatarId | undefined) ?? AVATAR_IDS[0],
  );
  const [birthYear, setBirthYear] = useState(child?.birthYear ?? years[years.length - 1]);
  const [uiLocale, setUiLocale] = useState<Language>(
    (child?.uiLocale as Language | undefined) ?? 'en',
  );
  const [errorKey, setErrorKey] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const input: ChildInput = {
      nickname,
      avatarId,
      birthYear: Number(birthYear),
      uiLocale,
      voiceEnId: null,
      voiceViId: null,
      autoVoice: false,
    };
    const result = child ? await updateChild(child.id, input) : await createChild(input);
    setSaving(false);
    if (result.ok) {
      onSaved();
    } else {
      setErrorKey(result.errorKey);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 text-base">
      <label className="flex flex-col gap-2">
        {t('children.nickname')}
        <input
          className="min-h-11 rounded-md border border-border px-3"
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
        />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend>{t('children.avatar')}</legend>
        <div className="grid grid-cols-4 gap-3">
          {AVATAR_IDS.map((id) => (
            <ChoiceTile
              fill
              key={id}
              label={t(`children.avatars.${id}`)}
              icon={<span className="text-3xl">{AVATAR_EMOJI[id]}</span>}
              state={avatarId === id ? 'selected' : 'idle'}
              onSelect={() => setAvatarId(id)}
            />
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-2">
        {t('children.birthYear')}
        <select
          className="min-h-11 rounded-md border border-border px-3"
          value={birthYear}
          onChange={(event) => setBirthYear(Number(event.target.value))}
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-2">
        {t('children.language')}
        <select
          className="min-h-11 rounded-md border border-border px-3"
          value={uiLocale}
          onChange={(event) => setUiLocale(event.target.value as Language)}
        >
          {SUPPORTED_LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {t(`children.languageNames.${language}`)}
            </option>
          ))}
        </select>
      </label>
      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {t('children.save')}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          {t('children.cancel')}
        </Button>
      </div>
    </form>
  );
}
