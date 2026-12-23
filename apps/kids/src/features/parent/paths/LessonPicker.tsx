import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Language } from '../../../shared/i18n/i18n';
import { localize } from '../../../shared/i18n/localize';
import { ADULT_INPUT } from '../../../shared/ui/adult-input';
import { findLessons, type LessonGroup, subjectKeys } from './find-lessons';

type LessonPickerProps = {
  groups: LessonGroup[];
  chosenIds: string[];
  /** No more lessons fit into the path. */
  full: boolean;
  onAdd: (lessonId: string) => void;
};

export function LessonPicker({ groups, chosenIds, full, onAdd }: LessonPickerProps) {
  const { t, i18n } = useTranslation();
  const language: Language = i18n.language === 'vi' ? 'vi' : 'en';
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('');
  const found = findLessons(groups, query, subject || undefined);
  const searching = query.trim() !== '';

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="search"
          aria-label={t('paths.find')}
          placeholder={t('paths.find')}
          className={ADULT_INPUT}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label={t('paths.allSubjects')}
          className={ADULT_INPUT}
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        >
          <option value="">{t('paths.allSubjects')}</option>
          {subjectKeys(groups).map((key) => (
            <option key={key} value={key}>
              {t(key)}
            </option>
          ))}
        </select>
      </div>
      {found.length === 0 ? <p role="status">{t('paths.noMatch')}</p> : null}
      <div className="flex flex-col gap-2">
        {found.map(({ level, subjectKey, lessons }) => (
          // The key opens every level with a match when a search starts, and closes them after it.
          <details
            key={`${level.id}:${searching}`}
            open={searching}
            className="rounded-2xl border border-border"
          >
            <summary className="min-h-12 cursor-pointer rounded-2xl px-4 py-2.5 focus-visible:outline-3 focus-visible:outline-primary">
              <span className="font-semibold">{localize(level.title, language)}</span>{' '}
              <span className="text-base text-ink-soft">
                {t(subjectKey)} · {t('paths.count', { count: lessons.length })}
              </span>
            </summary>
            <ul className="flex flex-col divide-y divide-border px-4 pb-2">
              {lessons.map(({ lessonId, title: lessonTitle }) => {
                const title = localize(lessonTitle, language);
                const added = chosenIds.includes(lessonId);
                const label = added ? t('paths.added') : t('paths.add');
                return (
                  <li key={lessonId} className="flex items-center gap-3 py-1.5">
                    <span className="min-w-0 flex-1 break-words leading-snug">{title}</span>
                    <Button
                      size="sm"
                      variant={added ? 'ghost' : 'secondary'}
                      aria-label={`${label}: ${title}`}
                      // Not `disabled` once added: that would throw away the keyboard focus.
                      aria-disabled={added}
                      disabled={full && !added}
                      className="shrink-0 px-4!"
                      onClick={() => (added ? undefined : onAdd(lessonId))}
                    >
                      {label}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </div>
    </>
  );
}
