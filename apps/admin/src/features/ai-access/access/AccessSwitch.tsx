import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { Notice } from '../../../shared/ui/Notice';
import { usePasswordAgain } from '../../session/use-password-again';
import { type AiSettings, loadSettings, saveSettings } from '../ai-access-api';

/** For the admin: AI access as a whole, and whether new people may ask. */
export function AccessSwitch() {
  const { t } = useTranslation();
  const passwordAgain = usePasswordAgain();
  const [state, reload] = useLoadable(loadSettings);
  const [isAsking, setIsAsking] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();

  async function save(settings: AiSettings) {
    setIsAsking(false);
    const result = await passwordAgain.run(() => saveSettings(settings));
    setErrorKey(result.ok ? undefined : result.errorKey);
    reload();
  }

  if (state.status === 'loading') return null;
  if (state.status === 'failed') return <Notice tone="error">{t(state.errorKey)}</Notice>;
  const { accessOn, requestsOn } = state.data;

  return (
    <div className="flex flex-col gap-3">
      <Notice tone={accessOn ? 'success' : 'warning'}>
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1 font-bold">
            {t(accessOn ? 'aiAccess.switch.isOn' : 'aiAccess.switch.isOff')}
          </p>
          <Button
            size="compact"
            variant="secondary"
            onClick={() =>
              accessOn ? setIsAsking(true) : void save({ accessOn: true, requestsOn: false })
            }
          >
            {t(accessOn ? 'aiAccess.switch.turnOff' : 'aiAccess.switch.turnOn')}
          </Button>
        </div>
      </Notice>
      {accessOn ? (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-primary"
            checked={requestsOn}
            onChange={(event) => void save({ accessOn, requestsOn: event.target.checked })}
          />
          {t('aiAccess.switch.requests')}
        </label>
      ) : null}
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      {isAsking ? (
        <ConfirmDialog
          title={t('aiAccess.switch.turnOff')}
          confirmLabel={t('aiAccess.switch.turnOffNow')}
          onConfirm={() => void save({ accessOn: false, requestsOn: false })}
          onCancel={() => setIsAsking(false)}
        >
          <p>{t('aiAccess.switch.turnOffExplain')}</p>
        </ConfirmDialog>
      ) : null}
      {passwordAgain.dialog}
    </div>
  );
}
