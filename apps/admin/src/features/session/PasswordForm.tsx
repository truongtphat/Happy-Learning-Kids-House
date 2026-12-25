import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Notice } from '../../shared/ui/Notice';
import { login, type LoginResult } from './session';

type LoginDone = Extract<LoginResult, { ok: true }>;

type PasswordFormProps = {
  /** Why the person has to start again, if so. */
  startErrorKey?: string;
  onDone: (result: LoginDone) => void;
};

export function PasswordForm({ startErrorKey, onDone }: PasswordFormProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState(startErrorKey);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrorKey(undefined);
    const result = await login(email, password);
    setSending(false);
    if (result.ok) onDone(result);
    else setErrorKey(result.errorKey);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        {t('signIn.email')}
        <input
          type="email"
          autoComplete="username"
          className={INPUT_CLASSES}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-2">
        {t('signIn.password')}
        <input
          type="password"
          autoComplete="current-password"
          className={INPUT_CLASSES}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      <Button type="submit" size="compact" disabled={sending}>
        {sending ? t('signIn.submitting') : t('signIn.submit')}
      </Button>
    </form>
  );
}
