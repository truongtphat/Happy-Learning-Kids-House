import { useTranslation } from 'react-i18next';

import type { ActivityFormProps } from './activity-forms';

export function UnsupportedActivityForm({ activity }: ActivityFormProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <p className="text-ink-soft">{t('editor.unsupportedActivity')}</p>
      <pre className="overflow-x-auto rounded-xl border border-border p-3">
        {JSON.stringify(activity, null, 2)}
      </pre>
    </div>
  );
}
