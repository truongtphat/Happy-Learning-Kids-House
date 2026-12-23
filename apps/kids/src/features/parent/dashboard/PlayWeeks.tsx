import { useTranslation } from 'react-i18next';

import { playWeeks } from './play-weeks';
import type { ChildSummary } from './summary-api';
import { dateRangeLabel } from './summary-format';

type PlayWeeksProps = { days: ChildSummary['playDays'] };

/** Plain numbers on purpose: no goals and no comparison between weeks. */
export function PlayWeeks({ days }: PlayWeeksProps) {
  const { t, i18n } = useTranslation();
  return (
    <>
      <ul className="flex flex-col divide-y divide-border">
        {playWeeks(days).map(({ from, to, minutes, daysPlayed }) => (
          <li key={from} className="flex flex-wrap justify-between gap-x-4 py-2">
            <span>{dateRangeLabel(from, to, i18n.language)}</span>
            <span className="text-ink-soft">
              {t('dashboard.minutes', { count: minutes })} ·{' '}
              {t('dashboard.days', { count: daysPlayed })}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-base text-ink-soft">{t('dashboard.timeNote')}</p>
    </>
  );
}
