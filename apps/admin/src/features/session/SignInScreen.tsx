import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { Notice } from '../../shared/ui/Notice';
import { Panel } from '../../shared/ui/Panel';
import { login } from './session';

const INPUT_CLASSES = 'min-h-11 rounded-xl border border-ink-soft bg-card px-3';

export function SignInScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState<string>();
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrorKey(undefined);
    const result = await login(email, password);
    setSending(false);
    if (result.ok) navigate('/', { replace: true });
    else setErrorKey(result.errorKey);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <Panel>
        <div className="mb-5 flex items-center gap-3">
          <img src="/icon-192.png" alt="" className="size-12 rounded-xl" />
          <h1 className="font-heading text-2xl font-semibold">{t('signIn.title')}</h1>
        </div>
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
      </Panel>
    </main>
  );
}
