import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { useDateFormat } from '../../../shared/i18n/use-date-format';
import { Notice } from '../../../shared/ui/Notice';
import { Panel } from '../../../shared/ui/Panel';
import { endConnection, loadConnections } from '../ai-access-api';

/** The server lists the person's own tools, and for an admin everybody's. */
export function ConnectionList() {
  const { t } = useTranslation();
  const formatDate = useDateFormat();
  const [state, reload] = useLoadable(loadConnections);
  const [errorKey, setErrorKey] = useState<string>();

  async function disconnect(id: string) {
    const result = await endConnection(id);
    setErrorKey(result.ok ? undefined : result.errorKey);
    reload();
  }

  return (
    <Panel title={t('aiAccess.connections.title')}>
      <div className="flex flex-col gap-3">
        {state.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
        {state.status === 'failed' ? <Notice tone="error">{t(state.errorKey)}</Notice> : null}
        {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
        {state.status === 'ready' && state.data.length === 0 ? (
          <p>{t('aiAccess.connections.none')}</p>
        ) : null}
        {state.status === 'ready' && state.data.length > 0 ? (
          <ul>
            {state.data.map((connection) => {
              const person = connection.name ?? connection.email ?? '';
              return (
                <li
                  key={connection.id}
                  className="flex flex-wrap items-center gap-3 border-t border-border py-3 first:border-t-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{connection.tool}</p>
                    <p className="break-words text-ink-soft">
                      {person}
                      {connection.connectedAt ? ` · ${formatDate(connection.connectedAt)}` : ''}
                    </p>
                  </div>
                  <Button
                    size="compact"
                    variant="secondary"
                    aria-label={`${t('aiAccess.connections.disconnect')}: ${connection.tool}, ${person}`}
                    onClick={() => void disconnect(connection.id)}
                  >
                    {t('aiAccess.connections.disconnect')}
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </Panel>
  );
}
