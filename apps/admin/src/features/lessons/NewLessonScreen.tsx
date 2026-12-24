import { type Language, localize, type LocalizedText } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';

import { languageName } from '../../shared/i18n/language-name';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { LocalizedTextField } from '../editor/LocalizedTextField';
import { useSession } from '../session/session';
import { canCreateDraft } from './lesson-actions';
import { useLevels } from './lesson-hooks';
import { createLesson, type StaffLevel } from './lessons-api';
import { groupByIsland, languagesWithLevels, levelsFor, type Teaching } from './level-choice';

const MAX_TITLE_LENGTH = 80;

export function NewLessonScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const [levels] = useLevels();

  if (session.status === 'signedIn' && !canCreateDraft(session.role)) {
    return <Navigate to="/lessons" replace />;
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Link to="/lessons" className="inline-flex min-h-11 items-center self-start underline">
        {t('lessons.backToList')}
      </Link>
      <h1 className="font-heading text-2xl font-semibold">{t('newLesson.title')}</h1>
      {levels.status === 'loading' ? <p role="status">{t('lessons.loading')}</p> : null}
      {levels.status === 'failed' ? <Notice tone="error">{t(levels.errorKey)}</Notice> : null}
      {levels.status === 'ready' ? <NewLessonForm levels={levels.data} /> : null}
    </div>
  );
}

function NewLessonForm({ levels }: { levels: StaffLevel[] }) {
  const { t } = useTranslation();
  const interfaceLanguage = useLanguage();
  const navigate = useNavigate();
  const [title, setTitle] = useState<LocalizedText>({ en: '' });
  const [kind, setKind] = useState<'subject' | 'language'>();
  const [language, setLanguage] = useState<Language>();
  const [levelId, setLevelId] = useState('');
  const [errorKey, setErrorKey] = useState<string>();
  const [busy, setBusy] = useState(false);

  const teaching: Teaching | undefined = kind === 'language' ? language : kind;
  const fittingLevels = teaching ? levelsFor(levels, teaching) : [];
  // Looked up among the fitting levels, so a level of another answer never counts as chosen.
  const level = fittingLevels.find(({ id }) => id === levelId);
  const hasTitles = title.en.trim() !== '' && (title.vi ?? '').trim() !== '';

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!level || !hasTitles || busy) return;
    setBusy(true);
    setErrorKey(undefined);
    const result = await createLesson(level.id, title);
    if (result.ok) {
      void navigate(`/lessons/${result.data.id}/versions/1`, { replace: true });
      return;
    }
    setBusy(false);
    setErrorKey(result.errorKey);
  }

  function choose(nextKind: 'subject' | 'language', nextLanguage?: Language) {
    setKind(nextKind);
    setLanguage(nextLanguage);
    setLevelId('');
  }

  return (
    <Panel>
      <form className="flex flex-col gap-6" onSubmit={(event) => void create(event)}>
        <LocalizedTextField
          label={t('lessons.columns.title')}
          value={title}
          onChange={setTitle}
          readOnly={busy}
          maxLength={MAX_TITLE_LENGTH}
        />

        <fieldset className="flex flex-col gap-3" disabled={busy}>
          <legend className="mb-2 font-bold">{t('newLesson.teaches')}</legend>
          <RadioRow
            name="kind"
            checked={kind === 'subject'}
            onChoose={() => choose('subject')}
            help={t('newLesson.subjectHelp')}
          >
            {t('newLesson.subject')}
          </RadioRow>
          <RadioRow
            name="kind"
            checked={kind === 'language'}
            onChoose={() => choose('language')}
            help={t('newLesson.languageHelp')}
          >
            {t('newLesson.language')}
          </RadioRow>
          {kind === 'language' ? (
            <div
              role="radiogroup"
              aria-label={t('newLesson.language')}
              className="ml-8 flex flex-wrap gap-x-6"
            >
              {languagesWithLevels(levels).map((option) => (
                <RadioRow
                  key={option}
                  name="language"
                  checked={language === option}
                  onChoose={() => choose('language', option)}
                >
                  {languageName(option, interfaceLanguage)}
                </RadioRow>
              ))}
            </div>
          ) : null}
        </fieldset>

        {teaching ? (
          <label className="flex max-w-md flex-col gap-1">
            {t('newLesson.level')}
            <select
              className={INPUT_CLASSES}
              value={level?.id ?? ''}
              disabled={busy}
              onChange={(event) => setLevelId(event.target.value)}
            >
              <option value="" />
              {groupByIsland(fittingLevels).map((group) => (
                <optgroup
                  key={group[0]?.islandSlug}
                  label={group[0] ? localize(group[0].islandName, interfaceLanguage) : ''}
                >
                  {group.map((option) => (
                    <option key={option.id} value={option.id}>
                      {localize(option.title, interfaceLanguage)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        ) : null}

        {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
        <div>
          <Button type="submit" size="compact" disabled={busy || !level || !hasTitles}>
            {t('newLesson.create')}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

type RadioRowProps = {
  name: string;
  checked: boolean;
  onChoose: () => void;
  help?: string;
  children: ReactNode;
};

function RadioRow({ name, checked, onChoose, help, children }: RadioRowProps) {
  const helpId = useId();
  return (
    <div>
      <label className="flex min-h-11 items-center gap-3 font-bold">
        <input
          type="radio"
          name={name}
          className="size-5 accent-primary"
          checked={checked}
          aria-describedby={help ? helpId : undefined}
          onChange={onChoose}
        />
        {children}
      </label>
      {help ? (
        <p id={helpId} className="ml-8 text-ink-soft">
          {help}
        </p>
      ) : null}
    </div>
  );
}
