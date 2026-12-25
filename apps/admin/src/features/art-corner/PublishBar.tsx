import { useLanguage } from '@dreamylearn/language/i18n';
import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { Panel } from '../../shared/ui/Panel';
import type { UnpublishedChange } from './unpublished-changes';

type PublishBarProps = {
  changes: UnpublishedChange[];
  hasUnsavedCrayons: boolean;
  busy: boolean;
  onPublish: () => void;
};

/** Children see nothing new until this is pressed. */
export function PublishBar({ changes, hasUnsavedCrayons, busy, onPublish }: PublishBarProps) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {changes.length === 0 ? (
          <p role="status" className="flex items-center gap-2 font-bold">
            <Icon name="check" />
            {t('artCorner.publish.done')}
          </p>
        ) : (
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-bold">
              {t('artCorner.publish.waiting', { count: changes.length })}
            </summary>
            <ul className="list-disc pl-6">
              {changes.map(({ kind, name }, index) => (
                <li key={index}>
                  {t(`artCorner.publish.change.${kind}`, { name: name?.[language] })}
                </li>
              ))}
            </ul>
          </details>
        )}
        <Button
          size="compact"
          disabled={busy || hasUnsavedCrayons || changes.length === 0}
          onClick={onPublish}
        >
          {t('artCorner.publish.button')}
        </Button>
      </div>
      {hasUnsavedCrayons ? <p className="mt-2">{t('artCorner.publish.saveFirst')}</p> : null}
    </Panel>
  );
}
