import { useTranslation } from 'react-i18next';

import { Panel } from '../../../shared/ui/Panel';
import type { Usage } from '../ai-access-api';
import { toolRows } from './usage-numbers';
import { UsageTable } from './UsageTable';
import { useUsageFormat } from './use-usage-format';

export function ToolUsage({ usage }: { usage: Usage }) {
  const { t } = useTranslation();
  const format = useUsageFormat();
  const label = (key: string) => t(`aiAccess.usage.columns.${key}`);
  return (
    <Panel title={t('aiAccess.usage.tools')}>
      <UsageTable
        label={t('aiAccess.usage.tools')}
        rows={toolRows(usage)}
        keyOf={({ tool }) => tool}
        columns={[
          { key: 'tool', label: label('tool'), cell: ({ tool }) => tool },
          {
            key: 'calls',
            label: label('calls'),
            isNumber: true,
            cell: ({ calls }) => format.count(calls),
          },
          {
            key: 'errors',
            label: label('errors'),
            isNumber: true,
            cell: ({ errors }) => format.count(errors),
          },
          {
            key: 'time',
            label: label('time'),
            isNumber: true,
            cell: ({ averageMs }) => format.seconds(averageMs),
          },
          {
            key: 'last',
            label: label('last'),
            isNumber: true,
            cell: ({ lastDay }) => format.day(lastDay),
          },
        ]}
      />
    </Panel>
  );
}
