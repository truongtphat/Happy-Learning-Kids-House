import { useTranslation } from 'react-i18next';

import { Panel } from '../../../shared/ui/Panel';
import type { Usage } from '../ai-access-api';
import { DayBars } from './DayBars';
import { type ClientDays, clientDays, daysBetween, scaleTop } from './usage-numbers';
import { UsageTable } from './UsageTable';
import { useUsageFormat } from './use-usage-format';

export function DailyCalls({ usage }: { usage: Usage }) {
  const { t } = useTranslation();
  const format = useUsageFormat();
  const days = daysBetween(usage.from, usage.to);
  const rows = clientDays(usage);
  const top = scaleTop(Math.max(...rows.flatMap((row) => row.calls)));

  function nameOf({ client, isSaidByTool }: ClientDays): string {
    if (!client) return t('aiAccess.usage.otherTools');
    return isSaidByTool ? t('aiAccess.usage.saidByTool', { name: client }) : client;
  }

  const daysWithCalls = days
    .map((day, index) => ({ day, calls: rows.map((row) => row.calls[index]!) }))
    .filter(({ calls }) => calls.some(Boolean))
    .reverse();

  return (
    <Panel title={t('aiAccess.usage.perDay')}>
      <div className="flex flex-col gap-5">
        {rows.map((row) => (
          <DayBars
            key={nameOf(row)}
            name={nameOf(row)}
            days={days}
            calls={row.calls}
            total={row.total}
            top={top}
          />
        ))}
        <details>
          <summary className="min-h-11 cursor-pointer content-center font-bold focus-visible:outline-3 focus-visible:outline-primary">
            {t('aiAccess.usage.asTable')}
          </summary>
          <UsageTable
            label={t('aiAccess.usage.perDay')}
            rows={daysWithCalls}
            keyOf={({ day }) => day}
            columns={[
              {
                key: 'day',
                label: t('aiAccess.usage.columns.day'),
                cell: ({ day }) => format.day(day),
              },
              ...rows.map((row, index) => ({
                key: nameOf(row),
                label: nameOf(row),
                isNumber: true,
                cell: ({ calls }: (typeof daysWithCalls)[number]) => format.count(calls[index]!),
              })),
            ]}
          />
        </details>
      </div>
    </Panel>
  );
}
