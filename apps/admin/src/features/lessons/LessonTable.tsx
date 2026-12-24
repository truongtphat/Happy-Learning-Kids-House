import { localize, otherLanguage, taughtLanguage } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { languageName } from '../../shared/i18n/language-name';
import { LinkButton } from '../../shared/ui/LinkButton';
import type { LessonGroup } from './filter-lessons';
import { lessonLinkState } from './lesson-list-address';
import { latestVersionPath, nextStep, type Viewer } from './lesson-next-step';
import type { LessonListItem } from './lessons-api';
import { StatusBadge } from './StatusBadge';

const ISLAND_MARKS: Record<string, string> = {
  language: 'bg-island-language',
  math: 'bg-island-math',
  science: 'bg-island-science',
  logic: 'bg-island-logic',
  stories: 'bg-island-stories',
};

const CELL = 'border-t border-border px-4 py-2 text-left align-middle font-normal';

/** All lessons of one level. */
export function LessonTable({ group, viewer }: { group: LessonGroup; viewer: Viewer }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { islandSlug, islandName, levelTitle, contentLanguage } = group;
  const taught = taughtLanguage(islandSlug, contentLanguage);
  const groupName = `${localize(islandName, language)} · ${localize(levelTitle, language)}`;

  return (
    <section>
      <h2 className="mb-2 flex items-center gap-3 font-heading text-lg font-semibold">
        <span
          aria-hidden="true"
          className={`size-3 rounded-sm ${ISLAND_MARKS[islandSlug] ?? 'bg-border'}`}
        />
        {groupName}
        {taught ? (
          <span className="font-body text-base font-normal text-ink-soft">
            {t('lessons.teaches')}: {languageName(taught, language)}
          </span>
        ) : null}
      </h2>
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
        <table
          aria-label={groupName}
          className="w-full table-fixed border-separate border-spacing-0"
        >
          <thead className="text-ink-soft max-sm:sr-only">
            <tr>
              <th scope="col" className="w-[42%] px-4 py-2 text-left font-normal">
                {t('lessons.columns.title')}
              </th>
              <th scope="col" className="px-4 py-2 text-left font-normal">
                {t('lessons.columns.latest')}
              </th>
              <th scope="col" className="px-4 py-2 text-left font-normal max-lg:hidden">
                {t('lessons.columns.published')}
              </th>
              <th scope="col" className="px-4 py-2">
                <span className="sr-only">{t('voices.columns.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {group.lessons.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} viewer={viewer} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function LessonRow({ lesson, viewer }: { lesson: LessonListItem; viewer: Viewer }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { search } = useLocation();
  const title = localize(lesson.title, language);
  const secondLanguage = otherLanguage(language);
  const stepLabel = t(`common.${nextStep(lesson, viewer)}`);

  return (
    <tr className="max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:items-center">
      <th scope="row" className={`${CELL} max-sm:col-span-2 max-sm:pb-0`}>
        <span className="block font-bold">{title}</span>
        <span lang={secondLanguage} className="block text-ink-soft">
          {localize(lesson.title, secondLanguage)}
        </span>
      </th>
      <td className={`${CELL} max-sm:border-t-0`}>
        {lesson.latestStatus ? (
          <StatusBadge status={lesson.latestStatus} />
        ) : (
          <span className="text-ink-soft">{t('lessons.noVersions')}</span>
        )}
      </td>
      <td className={`${CELL} max-lg:hidden`}>
        {lesson.currentPublishedVersion ? (
          t('lessons.versionLabel', { version: lesson.currentPublishedVersion })
        ) : (
          <span className="text-ink-soft">{t('lessons.notPublished')}</span>
        )}
      </td>
      <td className={`${CELL} text-right max-sm:border-t-0`}>
        <LinkButton
          to={latestVersionPath(lesson)}
          state={lessonLinkState(search)}
          aria-label={`${stepLabel}: ${title}`}
        >
          {stepLabel}
        </LinkButton>
      </td>
    </tr>
  );
}
