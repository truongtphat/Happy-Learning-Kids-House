import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ADULT_INPUT } from '../../shared/ui/adult-input';
import { PrivacyLink } from './PrivacyLink';
import { login, register } from './session';
import { Field } from './shared/Field';
import { TabList } from './shared/TabList';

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
    <div className="flex flex-col gap-5">
      <TabList
        tabs={[
          { id: 'login', label: t('account.loginTab') },
          { id: 'register', label: t('account.registerTab') },
        ]}
        selected={mode}
        onSelect={switchMode}
      />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label={t('account.email')}>
          <input
            type="email"
            autoComplete="email"
            className={ADULT_INPUT}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field
          label={t('account.password')}
          hint={isRegister ? t('account.passwordHint') : undefined}
        >
          <input
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            className={ADULT_INPUT}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        {isRegister ? (
          <div className="flex flex-col gap-2">
            <label className="flex min-h-11 items-start gap-3">
              <input
                type="checkbox"
                className="mt-0.5 size-6 shrink-0 accent-primary"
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
    </div>
  );
}
