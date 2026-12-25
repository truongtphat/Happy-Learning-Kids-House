import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { CardPage } from '../../../shared/ui/CardPage';
import { INPUT_CLASSES } from '../../../shared/ui/input-classes';
import { LinkButton } from '../../../shared/ui/LinkButton';
import { Notice } from '../../../shared/ui/Notice';
import { setNewPassword } from '../ai-access-api';

// The code stands behind "#", so the browser never sends it as part of the address.
export function NewPasswordScreen() {
  const { t } = useTranslation();
  const code = useLocation().hash.slice(1);
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState(code ? undefined : 'aiAccess.newPassword.linkEnded');
  const [isDone, setIsDone] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrorKey(undefined);
    const result = await setNewPassword(code, password);
    setSending(false);
    if (result.ok) setIsDone(true);
    else setErrorKey(result.errorKey);
  }

  return (
    <CardPage title={t('aiAccess.newPassword.title')}>
      {isDone ? (
        <div className="flex flex-col items-start gap-4">
          <Notice tone="success">{t('aiAccess.newPassword.done')}</Notice>
          <LinkButton variant="primary" to="/sign-in">
            {t('aiAccess.toSignIn')}
          </LinkButton>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2">
            {t('aiAccess.newPassword.label')}
            <input
              type="password"
              autoComplete="new-password"
              className={INPUT_CLASSES}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
          <Button type="submit" size="compact" disabled={sending || code === ''}>
            {t('aiAccess.newPassword.save')}
          </Button>
        </form>
      )}
    </CardPage>
  );
}
