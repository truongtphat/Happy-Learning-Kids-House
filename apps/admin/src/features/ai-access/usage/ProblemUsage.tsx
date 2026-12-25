import { useTranslation } from 'react-i18next';

import { Panel } from '../../../shared/ui/Panel';
import type { Usage } from '../ai-access-api';
import { guideOf } from './guide-of';
import { UsageTable } from './UsageTable';
import { useUsageFormat } from './use-usage-format';

const MOST = 10;

/** The words for most codes exist already where people meet the same problem. */
const wordKeys = (code: string) => [
  `aiAccess.usage.codes.${code}`,
  `lessons.problems.${code}`,
  `inbox.problems.${code}`,
];

export function ProblemUsage({ usage }: { usage: Usage }) {
  const { t, i18n } = useTranslation();
  const format = useUsageFormat();
  const label = (key: string) => t(`aiAccess.usage.columns.${key}`);
  const wordsFor = (code: string) => wordKeys(code).find((key) => i18n.exists(key));

  return (
    <Panel title={t('aiAccess.usage.problems')}>
      <p className="mb-2 text-ink-soft">{t('aiAccess.usage.problemsHint')}</p>
      <UsageTable
        label={t('aiAccess.usage.problems')}
        rows={usage.problems.slice(0, MOST)}
        keyOf={({ tool, code }) => `${tool} ${code}`}
        columns={[
          {
            key: 'problem',
            label: label('problem'),
            cell: ({ code }) => {
              const key = wordsFor(code);
              return key ? t(key) : code;
            },
          },
          {
            key: 'count',
            label: label('count'),
            isNumber: true,
            cell: ({ count }) => format.count(Number(count)),
          },
          { key: 'tool', label: label('tool'), cell: ({ tool }) => tool },
          { key: 'guide', label: label('guide'), cell: ({ tool }) => guideOf(tool) ?? '–' },
        ]}
      />
    </Panel>
  );
}
