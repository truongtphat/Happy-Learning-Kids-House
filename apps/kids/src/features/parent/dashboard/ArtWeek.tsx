import { useTranslation } from 'react-i18next';

import { Panel } from '../shared/Panel';
import { lastWeek } from './play-weeks';
import type { ChildSummary } from './summary-api';
import { startedMinutes } from './summary-format';

type ArtWeekProps = { days: ChildSummary['playDays'] };

/** Only for a child who was there. No advice to use it. */
export function ArtWeek({ days }: ArtWeekProps) {
  const { t } = useTranslation();
  const hasVisited = days.some(
    ({ artSeconds, drawings }) => Number(artSeconds) > 0 || Number(drawings) > 0,
  );
  if (!hasVisited) return null;

  const week = lastWeek(days);
  const seconds = week.reduce((sum, { artSeconds }) => sum + Number(artSeconds), 0);
  const count = week.reduce((sum, { drawings }) => sum + Number(drawings), 0);
  return (
    <Panel title={t('record.art')}>
      <p>{t('record.artWeek', { minutes: startedMinutes(seconds), count })}</p>
      <p className="text-base text-ink-soft">{t('record.artNote')}</p>
    </Panel>
  );
}
