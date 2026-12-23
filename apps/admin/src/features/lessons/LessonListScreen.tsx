import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { FilterButtons } from '../../shared/ui/FilterButtons';
import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { SearchField } from '../../shared/ui/SearchField';
import { useSession } from '../session/session';
import {
  filterByStatus,
  groupByLevel,
  searchLessons,
  STATUS_FILTERS,
  toStatusFilter,
} from './filter-lessons';
import { type LessonsForStaff, useLessonsForStaff } from './lesson-hooks';
import { LessonTable } from './LessonTable';

export function LessonListScreen() {
  const { t } = useTranslation();
  const [state] = useLessonsForStaff();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <h1 className="font-heading text-2xl font-semibold">{t('lessons.title')}</h1>
      {state.status === 'loading' ? <p role="status">{t('lessons.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? <FilteredLessons {...state.data} /> : null}
    </div>
  );
}

function FilteredLessons({ lessons, staffId }: LessonsForStaff) {
  const { t } = useTranslation();
  const session = useSession();
  // The filters live in the address, so Back returns to the same list.
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const status = toStatusFilter(params.get('status'));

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

  const found = searchLessons(lessons, query);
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
      </div>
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
