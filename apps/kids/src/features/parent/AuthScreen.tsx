import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PrivacyLink } from './PrivacyLink';
import { login, register } from './session';

type AuthMode = 'login' | 'register';

export function AuthScreen() {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setErrorKey(undefined);
    const result =
      mode === 'login'
        ? await login(email, password)
        : await register(email, password, i18n.language, consent);
    setLoading(false);
    if (!result.ok) setErrorKey(result.errorKey);
  }

  function switchMode(next: AuthMode) {
    setMode(next);
    setErrorKey(undefined);
  }

  const isRegister = mode === 'register';

  return (
    <section className="flex flex-col gap-6">
      <div role="tablist" className="flex gap-2">
        <Button
          role="tab"
          aria-selected={!isRegister}
          variant={isRegister ? 'secondary' : 'primary'}
          onClick={() => switchMode('login')}
        >
          {t('account.loginTab')}
        </Button>
        <Button
          role="tab"
          aria-selected={isRegister}
          variant={isRegister ? 'primary' : 'secondary'}
          onClick={() => switchMode('register')}
        >
          {t('account.registerTab')}
        </Button>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4 text-base">
        <label className="flex flex-col gap-2">
          {t('account.email')}
          <input
            type="email"
            autoComplete="email"
            className="min-h-11 rounded-md border border-border px-3"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-2">
          {t('account.password')}
          <input
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            className="min-h-11 rounded-md border border-border px-3"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {isRegister ? <span className="text-ink-soft">{t('account.passwordHint')}</span> : null}
        </label>
        {isRegister ? (
          <div className="flex flex-col gap-2">
            <label className="flex min-h-11 items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 size-5"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>{t('account.consent')}</span>
            </label>
            <PrivacyLink />
          </div>
        ) : null}
        {errorKey ? (
          <p role="alert" className="text-retry">
            {t(errorKey)}
          </p>
        ) : null}
        <Button type="submit" disabled={loading}>
          {loading ? t('account.loading') : isRegister ? t('account.register') : t('account.login')}
        </Button>
      </form>
    </section>
  );
}
