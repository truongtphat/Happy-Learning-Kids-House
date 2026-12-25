import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { FilterButtons } from '../../../shared/ui/FilterButtons';
import { Notice } from '../../../shared/ui/Notice';
import { useSession } from '../../session/session';
import { loadUsage } from '../ai-access-api';
import { DailyCalls } from './DailyCalls';
import { PeopleUsage } from './PeopleUsage';
import { ProblemUsage } from './ProblemUsage';
import { ToolUsage } from './ToolUsage';
import { type Period, PERIODS, periodUntil } from './usage-numbers';
import { UsageSummary } from './UsageSummary';

export function UsageScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const isAdmin = session.status === 'signedIn' && session.role === 'admin';
  const [period, setPeriod] = useState<Period>('30');
  const [state] = useLoadable(
    useCallback(() => {
      const { from, to } = periodUntil(new Date(), period);
      return loadUsage(from, to);
    }, [period]),
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="self-start">
        <FilterButtons
          label={t('aiAccess.usage.period')}
          options={PERIODS.map((days) => ({
            value: days,
            label: t('aiAccess.usage.days', { days }),
          }))}
          value={period}
          onChange={setPeriod}
        />
      </div>
      {isAdmin ? null : <p>{t('aiAccess.usage.onlyYours')}</p>}
      {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
      {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
      {state.status === 'ready' ? (
        state.data.totals.length === 0 ? (
          <p>{t('aiAccess.usage.empty')}</p>
        ) : (
          <>
            <UsageSummary usage={state.data} />
            <DailyCalls usage={state.data} />
            <ToolUsage usage={state.data} />
            {isAdmin ? <PeopleUsage usage={state.data} /> : null}
            {state.data.problems.length > 0 ? <ProblemUsage usage={state.data} /> : null}
          </>
        )
      ) : null}
      <p className="text-ink-soft">{t('aiAccess.usage.notRecorded')}</p>
    </div>
  );
}
