import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Notice } from '../../shared/ui/Notice';
import { enterSecondStep } from './second-step';
import { TICKET_ENDED } from './session';

type SecondStepFormProps = {
  ticket: string;
  onDone: () => void;
  /** The five minutes are over: back to the password. */
  onTicketEnded: () => void;
};

export function SecondStepForm({ ticket, onDone, onTicketEnded }: SecondStepFormProps) {
  const { t } = useTranslation();
  const [withRecoveryCode, setWithRecoveryCode] = useState(false);
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrorKey(undefined);
    const typed = withRecoveryCode ? code : code.replaceAll(/\s/g, '');
    const result = await enterSecondStep(ticket, typed, remember);
    setSending(false);
    if (result.ok) onDone();
    else if (result.errorKey === TICKET_ENDED) onTicketEnded();
    else setErrorKey(result.errorKey);
  }

  function switchKind() {
    setWithRecoveryCode(!withRecoveryCode);
    setCode('');
    setErrorKey(undefined);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        {t(withRecoveryCode ? 'secondStep.recoveryCode' : 'secondStep.enterCode')}
        <input
          key={withRecoveryCode ? 'recovery' : 'app'}
          autoFocus
          autoComplete="one-time-code"
          inputMode={withRecoveryCode ? 'text' : 'numeric'}
          className={INPUT_CLASSES}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
        />
        {t('secondStep.remember')}
      </label>
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      <Button type="submit" size="compact" disabled={sending || code.trim() === ''}>
        {sending ? t('signIn.submitting') : t('signIn.submit')}
      </Button>
      <Button size="compact" variant="secondary" onClick={switchKind}>
        {t(withRecoveryCode ? 'secondStep.useApp' : 'secondStep.useRecoveryCode')}
      </Button>
    </form>
  );
}
