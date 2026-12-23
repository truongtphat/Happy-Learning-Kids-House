import { useTranslation } from 'react-i18next';

import type { ChildSummary } from './summary-api';
import { barPercent, toMinutes, weekdayLabel } from './summary-format';

type PlayDaysChartProps = { days: ChildSummary['playDays'] };

const TRACK_HEIGHT_CLASS = 'h-28';

export function PlayDaysChart({ days }: PlayDaysChartProps) {
  const { t, i18n } = useTranslation();
  // The bars show the same rounded minutes as the numbers above them.
  const bars = days.map(({ date, seconds }) => ({ date, minutes: toMinutes(seconds) }));
  const maxMinutes = Math.max(0, ...bars.map(({ minutes }) => minutes));

  return (
    <ol className="grid grid-cols-7 gap-2" aria-label={t('dashboard.chartLabel')}>
      {bars.map(({ date, minutes }) => (
        <li key={date} className="flex flex-col items-center gap-1">
          <span aria-hidden="true" className="text-base font-semibold">
            {minutes}
          </span>
          <div className={`flex w-full max-w-10 items-end ${TRACK_HEIGHT_CLASS}`}>
            <div
              aria-hidden
              className="min-h-[3px] w-full rounded-t-lg bg-primary"
              style={{ height: `${barPercent(minutes, maxMinutes)}%` }}
            />
          </div>
          <span className="text-base text-ink-soft">{weekdayLabel(date, i18n.language)}</span>
          <span className="sr-only">{t('dashboard.minutes', { count: minutes })}</span>
        </li>
      ))}
    </ol>
  );
}
