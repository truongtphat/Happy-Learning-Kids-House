import { isLanguage, localize } from '@dreamylearn/language';
import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { languageName } from '../../shared/i18n/language-name';
import { FilterButtons } from '../../shared/ui/FilterButtons';
import { LinkButton } from '../../shared/ui/LinkButton';
import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { SearchField } from '../../shared/ui/SearchField';
import { useSession } from '../session/session';
import {
  ALL,
  filterByStatus,
  filterByTaught,
  groupByLevel,
  searchLessons,
  STATUS_FILTERS,
  taughtBy,
  toStatusFilter,
} from './filter-lessons';
import { canCreateDraft } from './lesson-actions';
import { type LessonsForStaff, useLessonsForStaff } from './lesson-hooks';
import { LessonTable } from './LessonTable';

export function LessonListScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const [state] = useLessonsForStaff();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold">{t('lessons.title')}</h1>
        {session.status === 'signedIn' && canCreateDraft(session.role) ? (
          <LinkButton variant="primary" to="/lessons/new">
            {t('newLesson.title')}
          </LinkButton>
        ) : null}
      </div>
      {state.status === 'loading' ? <p role="status">{t('lessons.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? <FilteredLessons {...state.data} /> : null}
    </div>
  );
}

function FilteredLessons({ lessons, hasMore, staffId }: LessonsForStaff) {
  const { t } = useTranslation();
  const session = useSession();
  // The filters live in the address, so Back returns to the same list.
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const status = toStatusFilter(params.get('status'));
  const interfaceLanguage = useLanguage();
  const taughtNames = new Map(
    lessons.map((lesson) => {
      const taught = taughtBy(lesson);
      const name = isLanguage(taught)
        ? languageName(taught, interfaceLanguage)
        : localize(lesson.islandName, interfaceLanguage);
      return [taught, name];
    }),
  );
  const requested = params.get('teaches') ?? ALL;
  const taught = taughtNames.has(requested) ? requested : ALL;

  if (lessons.length === 0) return <p className="text-ink-soft">{t('lessons.empty')}</p>;

  function changeParam(name: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  }

  const found = filterByTaught(searchLessons(lessons, query), taught);
  const groups = groupByLevel(filterByStatus(found, status));
  const viewer = { role: session.status === 'signedIn' ? session.role : '', staffId };

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <SearchField
          label={t('lessons.search')}
          value={query}
          onChange={(value) => changeParam('q', value)}
        />
        <FilterButtons
          label={t('voices.columns.status')}
          value={status}
          onChange={(value) => changeParam('status', value === 'all' ? '' : value)}
          options={STATUS_FILTERS.map((filter) => ({
            value: filter,
            label: t(filter === 'all' ? 'common.all' : `lessons.status.${filter}`),
            count: filterByStatus(found, filter).length,
          }))}
        />
        <FilterButtons
          label={t('lessons.teaches')}
          value={taught}
          onChange={(value) => changeParam('teaches', value === ALL ? '' : value)}
          options={[
            { value: ALL, label: t('common.all') },
            ...[...taughtNames].map(([value, label]) => ({ value, label })),
          ]}
        />
      </div>
      {hasMore ? (
        <Notice tone="warning">{t('lessons.onlyFirst', { count: lessons.length })}</Notice>
      ) : null}
      {groups.map((group) => (
        <LessonTable key={group.levelId} group={group} viewer={viewer} />
      ))}
      {groups.length === 0 ? (
        <Panel className="flex flex-col items-center gap-4 text-center">
          <p role="status">{t('lessons.noMatch')}</p>
          <Button
            size="compact"
            variant="secondary"
            onClick={() => setParams({}, { replace: true })}
          >
            {t('common.clearFilters')}
          </Button>
        </Panel>
      ) : null}
    </>
  );
}
