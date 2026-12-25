import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Notice } from '../../shared/ui/Notice';
import { confirmPassword } from './second-step';

export function PasswordAgainDialog({ onClose }: { onClose: (confirmed: boolean) => void }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState<string>();
  const [sending, setSending] = useState(false);

  async function confirm() {
    setSending(true);
    const result = await confirmPassword(password);
    setSending(false);
    if (result.ok) onClose(true);
    else setErrorKey(result.errorKey);
  }

  return (
    <ConfirmDialog
      title={t('secondStep.passwordAgain')}
      confirmLabel={t('secondStep.continue')}
      confirmDisabled={sending || password === ''}
      onConfirm={() => void confirm()}
      onCancel={() => onClose(false)}
    >
      <p>{t('secondStep.passwordAgainWhy')}</p>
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
    </ConfirmDialog>
  );
}
