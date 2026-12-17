import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { login } from './session';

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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="font-heading text-3xl">{t('signIn.title')}</h1>
      <form onSubmit={submit} className="flex flex-col gap-4 text-base">
        <label className="flex flex-col gap-2">
          {t('signIn.email')}
          <input
            type="email"
            autoComplete="username"
            className="min-h-11 rounded-md border border-border px-3"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-2">
          {t('signIn.password')}
          <input
            type="password"
            autoComplete="current-password"
            className="min-h-11 rounded-md border border-border px-3"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {errorKey ? (
          <p role="alert" className="text-retry">
            {t(errorKey)}
          </p>
        ) : null}
        <Button type="submit" disabled={sending}>
          {sending ? t('signIn.submitting') : t('signIn.submit')}
        </Button>
      </form>
    </main>
  );
}
