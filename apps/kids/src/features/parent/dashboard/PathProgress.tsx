import { useTranslation } from 'react-i18next';

import type { ChildSummary } from './summary-api';

type PathProgressProps = { path: NonNullable<ChildSummary['path']> };

export function PathProgress({ path }: PathProgressProps) {
  const { t } = useTranslation();
  return (
    <p className="flex flex-wrap justify-between gap-x-4">
      <span className="min-w-0 break-words">{path.title}</span>
      <span className="text-ink-soft">
        {t('dashboard.skillProgress', {
          done: path.lessonsCompleted,
          total: path.lessonsTotal,
        })}
      </span>
    </p>
  );
}
