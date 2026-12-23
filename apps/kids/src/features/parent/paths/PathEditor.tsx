import type { Catalog } from '@dreamylearn/lesson-schema';
import { Button } from '@dreamylearn/ui';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker } from 'react-router';

import type { Language } from '../../../shared/i18n/i18n';
import { localize } from '../../../shared/i18n/localize';
import { ADULT_INPUT } from '../../../shared/ui/adult-input';
import { Field } from '../shared/Field';
import { Panel } from '../shared/Panel';
import { PanelColumns } from '../shared/PanelColumns';
import { ChosenLessons } from './ChosenLessons';
import { lessonGroups } from './find-lessons';
import { LessonPicker } from './LessonPicker';
import { addLesson, MAX_LESSONS, MAX_TITLE_LENGTH, needsMixHint, sameOrder } from './path-draft';
import { type LearningPath, savePathInput } from './paths-api';
import { UnsavedQuestion } from './UnsavedQuestion';

type PathEditorProps = {
  catalog: Catalog;
  /** Left out for a new path. */
  path?: LearningPath;
  onUnsavedChange: (unsaved: boolean) => void;
  onSaved: () => void;
  onCancel: () => void;
};

export function PathEditor({ catalog, path, onUnsavedChange, onSaved, onCancel }: PathEditorProps) {
  const { t, i18n } = useTranslation();
  const language: Language = i18n.language === 'vi' ? 'vi' : 'en';
  const groups = useMemo(() => lessonGroups(catalog), [catalog]);
  const lessons = useMemo(
    () =>
      new Map(
        groups.flatMap(({ subjectKey, lessons: found }) =>
          found.map(({ lessonId, title }) => [lessonId, { title, subjectKey }] as const),
        ),
      ),
    [groups],
  );
  // Lessons that are gone cannot be saved again, so the draft starts without them.
  const [startIds] = useState(() => (path?.lessonIds ?? []).filter((id) => lessons.has(id)));
  const [title, setTitle] = useState(path?.title ?? '');
  const [lessonIds, setLessonIds] = useState(startIds);
  const [saving, setSaving] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();
  const [askingToLeave, setAskingToLeave] = useState(false);

  const unsaved = title !== (path?.title ?? '') || !sameOrder(lessonIds, startIds);
  // Also catches the Back button of the browser and of the parent area.
  const blocker = useBlocker(unsaved);
  const lessonsGone = startIds.length < (path?.lessonIds.length ?? 0);
  const full = lessonIds.length >= MAX_LESSONS;
  const titleOf = (lessonId: string) => {
    const lesson = lessons.get(lessonId);
    return lesson ? localize(lesson.title, language) : lessonId;
  };

  useEffect(() => {
    onUnsavedChange(unsaved);
    return () => onUnsavedChange(false);
  }, [unsaved, onUnsavedChange]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim() === '') {
      setErrorKey('paths.errors.invalid_path_title');
      return;
    }
    setSaving(true);
    const result = await savePathInput(path?.id, { title: title.trim(), lessonIds });
    setSaving(false);
    if (result.ok) onSaved();
    else setErrorKey(result.errorKey);
  }

  return (
    <form
      onSubmit={(event) => void save(event)}
      className="flex flex-col gap-5 [&_:is(button,input,select,summary)]:scroll-mb-28"
    >
      <h2 className="font-heading text-2xl font-semibold md:text-3xl">
        {path ? path.title : t('paths.new')}
      </h2>
      <PanelColumns
        left={
          <>
            <Panel>
              <Field label={t('paths.name')} hint={t('paths.nameHelp')}>
                <input
                  className={ADULT_INPUT}
                  value={title}
                  maxLength={MAX_TITLE_LENGTH}
                  autoComplete="off"
                  onChange={(event) => setTitle(event.target.value)}
                />
              </Field>
            </Panel>
            <Panel title={t('paths.inPath')}>
              <p className="text-ink-soft">{t('paths.count', { count: lessonIds.length })}</p>
              {lessonsGone ? <p>{t('paths.lessonsGone')}</p> : null}
              <ChosenLessons lessonIds={lessonIds} titleOf={titleOf} onChange={setLessonIds} />
              {full ? <p>{t('paths.lessonLimit')}</p> : null}
              {needsMixHint(lessonIds, (id) => lessons.get(id)?.subjectKey) ? (
                <p className="rounded-2xl bg-primary-soft p-4">{t('paths.mixHint')}</p>
              ) : null}
            </Panel>
          </>
        }
        right={
          <Panel title={t('paths.find')}>
            <LessonPicker
              groups={groups}
              chosenIds={lessonIds}
              full={full}
              onAdd={(lessonId) => setLessonIds((current) => addLesson(current, lessonId))}
            />
          </Panel>
        }
      />
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-3 rounded-t-3xl border border-border bg-card p-4">
        {errorKey ? (
          <p role="alert" className="text-retry">
            {t(errorKey)}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" type="submit" disabled={saving || lessonIds.length === 0}>
            {t('children.save')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => (unsaved ? setAskingToLeave(true) : onCancel())}
          >
            {t('children.cancel')}
          </Button>
          <span aria-hidden="true" className="text-ink-soft">
            {t('paths.count', { count: lessonIds.length })}
          </span>
        </div>
      </div>
      {askingToLeave ? (
        <UnsavedQuestion onStay={() => setAskingToLeave(false)} onLeave={onCancel} />
      ) : null}
      {blocker.state === 'blocked' ? (
        <UnsavedQuestion onStay={blocker.reset} onLeave={blocker.proceed} />
      ) : null}
    </form>
  );
}
