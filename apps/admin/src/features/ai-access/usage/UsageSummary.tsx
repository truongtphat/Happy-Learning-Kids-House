import { useTranslation } from 'react-i18next';

import type { Usage } from '../ai-access-api';
import { summaryOf } from './usage-numbers';
import { useUsageFormat } from './use-usage-format';

export function UsageSummary({ usage }: { usage: Usage }) {
  const { t } = useTranslation();
  const format = useUsageFormat();
  const { calls, errors, made, withdrawn, accepted } = summaryOf(usage);
  const tiles = [
    { key: 'calls', value: format.count(calls) },
    {
      key: 'errors',
      value: format.percent(errors) ?? format.partOf(errors),
      detail: format.percent(errors) ? format.partOf(errors) : undefined,
    },
    {
      key: 'made',
      value: format.count(made),
      detail: withdrawn
        ? t('aiAccess.usage.withdrawnToo', { number: format.count(withdrawn) })
        : undefined,
    },
    {
      key: 'accepted',
      value: format.percent(accepted) ?? format.partOf(accepted),
      detail: format.percent(accepted) ? format.partOf(accepted) : undefined,
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map(({ key, value, detail }) => (
        <div key={key} className="rounded-[var(--radius-card)] border border-border bg-card p-4">
          <dt className="text-ink-soft">{t(`aiAccess.usage.tiles.${key}`)}</dt>
          <dd className="font-heading text-3xl font-semibold">{value}</dd>
          {detail ? <dd className="text-ink-soft">{detail}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
