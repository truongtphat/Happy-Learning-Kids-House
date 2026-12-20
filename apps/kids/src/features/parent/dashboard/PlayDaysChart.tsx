import { useTranslation } from 'react-i18next';

import type { ChildSummary } from './summary-api';
import { barPercent, toMinutes, weekdayLabel } from './summary-format';

type PlayDaysChartProps = { days: ChildSummary['playDays'] };

const TRACK_HEIGHT_CLASS = 'h-24';

export function PlayDaysChart({ days }: PlayDaysChartProps) {
  const { t, i18n } = useTranslation();
  const maxSeconds = Math.max(0, ...days.map((day) => Number(day.seconds)));

  return (
    <ol className="grid grid-cols-7 gap-2" aria-label={t('dashboard.chartLabel')}>
      {days.map((day) => (
        <li key={day.date} className="flex flex-col items-center gap-1">
          <div
            className={`flex w-full items-end rounded-md bg-surface-muted ${TRACK_HEIGHT_CLASS}`}
          >
            <div
              aria-hidden
              className="w-full rounded-md bg-primary-soft"
              style={{ height: `${barPercent(day.seconds, maxSeconds)}%` }}
            />
          </div>
          <span>{weekdayLabel(day.date, i18n.language)}</span>
          <span>{t('dashboard.minutes', { count: toMinutes(day.seconds) })}</span>
        </li>
      ))}
    </ol>
  );
}
