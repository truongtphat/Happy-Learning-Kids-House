import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoadable } from '../../../shared/api/use-loadable';
import { CardPage } from '../../../shared/ui/CardPage';
import { INPUT_CLASSES } from '../../../shared/ui/input-classes';
import { LinkButton } from '../../../shared/ui/LinkButton';
import { Notice } from '../../../shared/ui/Notice';
import { loadRequestInfo, requestAccess } from '../ai-access-api';
import { AreaPicker } from './AreaPicker';
import { TermsConsent } from './TermsConsent';

const MAX_REASON = 500;

export function RequestAccessScreen() {
  const { t } = useTranslation();
  const [info] = useLoadable(loadRequestInfo);
  const [isSent, setIsSent] = useState(false);

  return (
    <CardPage title={t('aiAccess.request.title')}>
      <div className="flex flex-col gap-4">
        {info.status === 'loading' ? <p role="status">{t('nav.loading')}</p> : null}
        {info.status === 'failed' ? <Notice tone="error">{t(info.errorKey)}</Notice> : null}
        {info.status === 'ready' && !info.data.isOpen ? (
          <Notice tone="warning">{t('aiAccess.request.closed')}</Notice>
        ) : null}
        {isSent ? <Notice tone="success">{t('aiAccess.request.thanks')}</Notice> : null}
        {info.status === 'ready' && info.data.isOpen && !isSent ? (
          <RequestForm termsVersion={info.data.termsVersion} onSent={() => setIsSent(true)} />
        ) : null}
        <div>
          <LinkButton to="/sign-in">{t('aiAccess.toSignIn')}</LinkButton>
        </div>
      </div>
    </CardPage>
  );
}

function RequestForm({ termsVersion, onSent }: { termsVersion: string; onSent: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [accepted, setAccepted] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accepted) return setErrorKey('aiAccess.errors.terms');
    setSending(true);
    setErrorKey(undefined);
    const result = await requestAccess({ name, email, password, reason, areas, termsVersion });
    setSending(false);
    if (result.ok) onSent();
    else setErrorKey(result.errorKey);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p>{t('aiAccess.request.explain')}</p>
      <label className="flex flex-col gap-2">
        {t('aiAccess.request.name')}
        <input
          autoComplete="name"
          className={INPUT_CLASSES}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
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
        {t('aiAccess.newPassword.label')}
        <input
          type="password"
          autoComplete="new-password"
          className={INPUT_CLASSES}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-2">
        {t('aiAccess.request.reason')}
        <textarea
          rows={3}
          maxLength={MAX_REASON}
          className={INPUT_CLASSES}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      <AreaPicker chosen={areas} onChange={setAreas} />
      <TermsConsent label={t('aiAccess.terms.accept')} accepted={accepted} onChange={setAccepted} />
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      <Button type="submit" size="compact" disabled={sending}>
        {t('aiAccess.request.send')}
      </Button>
    </form>
  );
}
