import { useTranslation } from 'react-i18next';

import { Notice } from '../../../shared/ui/Notice';
import { Panel } from '../../../shared/ui/Panel';
import type { Me } from '../ai-access-api';

/** What a contributor sees who may not work yet, or not any more. */
export function AccessStateScreen({ me }: { me: Me }) {
  const { t } = useTranslation();
  return (
    <Panel>
      <div className="flex flex-col gap-4">
        {me.accessState === 'waiting' ? (
          <>
            <Notice tone="warning">{t('aiAccess.state.waiting')}</Notice>
            {me.checkWord ? (
              <p className="text-lg">{t('aiAccess.state.checkWord', { word: me.checkWord })}</p>
            ) : null}
          </>
        ) : null}
        {me.accessState === 'declined' ? (
          <>
            <Notice tone="warning">{t('aiAccess.state.declined')}</Notice>
            {me.note ? (
              <p className="whitespace-pre-line">
                {t('aiAccess.state.reason', { reason: me.note })}
              </p>
            ) : null}
          </>
        ) : null}
        {me.accessState === 'paused' ? (
          <Notice tone="warning">{t('aiAccess.state.paused')}</Notice>
        ) : null}
      </div>
    </Panel>
  );
}
