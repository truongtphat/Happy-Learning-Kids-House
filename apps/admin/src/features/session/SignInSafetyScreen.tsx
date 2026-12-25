import { Button } from '@dreamylearn/ui';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import {
  loadSecondStep,
  type SecondStepSetup as Setup,
  type SecondStepStatus,
  startSetup,
} from './second-step';
import { SecondStepSetup } from './SecondStepSetup';
import type { StaffResult } from './staff-call';
import { usePasswordAgain } from './use-password-again';

export function SignInSafetyScreen() {
  const { t } = useTranslation();
  const passwordAgain = usePasswordAgain();
  const [status, setStatus] = useState<SecondStepStatus>();
  const [setup, setSetup] = useState<Setup>();
  const [errorKey, setErrorKey] = useState<string>();

  const show = useCallback((result: StaffResult<SecondStepStatus>) => {
    if (result.ok) setStatus(result.data);
    else setErrorKey(result.errorKey);
  }, []);

  useEffect(() => {
    void loadSecondStep().then(show);
  }, [show]);

  async function begin() {
    setErrorKey(undefined);
    const result = await passwordAgain.run(() => startSetup());
    if (result.ok) setSetup(result.data);
    else setErrorKey(result.errorKey);
  }

  async function finish() {
    setSetup(undefined);
    show(await loadSecondStep());
  }

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <h1 className="font-heading text-3xl font-semibold">{t('secondStep.screenTitle')}</h1>
      <Panel title={t('secondStep.title')}>
        <div className="flex flex-col gap-4">
          <p>{t('secondStep.explain')}</p>
          {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
          {setup ? (
            <SecondStepSetup setup={setup} run={passwordAgain.run} onDone={() => void finish()} />
          ) : null}
          {status && !setup ? <Status status={status} onBegin={() => void begin()} /> : null}
        </div>
      </Panel>
      {passwordAgain.dialog}
    </div>
  );
}

function Status({ status, onBegin }: { status: SecondStepStatus; onBegin: () => void }) {
  const { t } = useTranslation();
  if (!status.isAvailable) return <Notice tone="warning">{t('secondStep.notAvailable')}</Notice>;
  return (
    <>
      {status.isSetUp ? (
        <Notice tone="success">
          {t('secondStep.isOn')} {t('secondStep.codesLeft', { count: status.recoveryCodesLeft })}
        </Notice>
      ) : (
        <Notice tone="warning">{t('secondStep.isOff')}</Notice>
      )}
      <Button size="compact" className="self-start" onClick={onBegin}>
        {t(status.isSetUp ? 'secondStep.setUpAgain' : 'secondStep.setUp')}
      </Button>
    </>
  );
}
