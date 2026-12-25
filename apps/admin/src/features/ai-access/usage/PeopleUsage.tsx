import { useLanguage } from '@dreamylearn/language/i18n';
import { useTranslation } from 'react-i18next';

import { Panel } from '../../../shared/ui/Panel';
import type { Usage } from '../ai-access-api';
import { type PersonRow, personRows } from './usage-numbers';
import { UsageTable } from './UsageTable';
import { useUsageFormat } from './use-usage-format';

const COUNTS = ['calls', 'made', 'accepted', 'declined', 'withdrawn', 'waiting'] as const;

export function PeopleUsage({ usage }: { usage: Usage }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const format = useUsageFormat();
  const label = (key: string) => t(`aiAccess.usage.columns.${key}`);
  return (
    <Panel title={t('aiAccess.usage.people')}>
      <UsageTable<PersonRow>
        label={t('aiAccess.usage.people')}
        rows={personRows(usage, language)}
        keyOf={({ id }) => id}
        columns={[
          {
            key: 'person',
            label: label('person'),
            cell: ({ name }) => <span className="break-words">{name}</span>,
          },
          ...COUNTS.map((key) => ({
            key,
            label: label(key),
            isNumber: true,
            cell: (row: PersonRow) => format.count(row[key]),
          })),
          {
            key: 'rounds',
            label: label('rounds'),
            isNumber: true,
            cell: ({ rounds }) => (rounds === undefined ? '–' : format.average(rounds)),
          },
        ]}
      />
    </Panel>
  );
}
