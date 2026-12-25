import { useLanguage } from '@dreamylearn/language/i18n';
import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { Panel } from '../../../../shared/ui/Panel';
import type { SceneDetail } from '../../scenes-api';

type VersionListProps = {
  versions: SceneDetail['versions'];
  busy: boolean;
  onUseAgain: (version: number) => void;
};

/** Every published version. Using one again changes only the draft. */
export function VersionList({ versions, busy, onUseAgain }: VersionListProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  if (versions.length === 0) return null;
  const dates = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });
  const newestFirst = [...versions].sort((a, b) => Number(b.version) - Number(a.version));

  return (
    <Panel title={t('scenes.earlierVersions')}>
      <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto p-1">
        {newestFirst.map(({ version, publishedAt }) => {
          const label = t('lessons.versionLabel', { version });
          return (
            <li key={version} className="flex flex-col items-start gap-1">
              <p>
                <strong>{label}</strong> · {dates.format(new Date(publishedAt))}
              </p>
              <Button
                size="compact"
                variant="secondary"
                disabled={busy}
                aria-label={`${t('scenes.useVersionAgain')}: ${label}`}
                onClick={() => onUseAgain(Number(version))}
              >
                {t('scenes.useVersionAgain')}
              </Button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
