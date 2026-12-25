import { Button } from '@dreamylearn/ui';
import { QRCodeSVG } from 'qrcode.react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { INPUT_CLASSES } from '../../shared/ui/input-classes';
import { Notice } from '../../shared/ui/Notice';
import { confirmSetup, type SecondStepSetup as Setup } from './second-step';
import type { StaffResult } from './staff-call';

const QR_SIZE = 200;

type SecondStepSetupProps = {
  setup: Setup;
  ticket?: string;
  /** Lets the screen ask for the password again when that is needed. */
  run?: <T>(call: () => Promise<StaffResult<T>>) => Promise<StaffResult<T>>;
  /** After the person has said that the recovery codes are saved. */
  onDone: () => void;
};

/** Scan, type a first code, save the recovery codes. The picture is drawn here; the secret goes nowhere else. */
export function SecondStepSetup({ setup, ticket, run, onDone }: SecondStepSetupProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<readonly string[]>();
  const [errorKey, setErrorKey] = useState<string>();
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrorKey(undefined);
    const confirm = () => confirmSetup(code.replaceAll(/\s/g, ''), ticket);
    const result = await (run ? run(confirm) : confirm());
    setSending(false);
    if (result.ok) setRecoveryCodes(result.data);
    else setErrorKey(result.errorKey);
  }

  if (recoveryCodes) return <RecoveryCodes codes={recoveryCodes} onSaved={onDone} />;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {ticket ? <p>{t('secondStep.required')}</p> : null}
      <p>{t('secondStep.scan')}</p>
      <div className="self-center rounded-xl bg-white p-3">
        <QRCodeSVG value={setup.address} size={QR_SIZE} title={t('secondStep.qrLabel')} />
      </div>
      <p>
        {t('secondStep.typeSecret')}
        <code className="block font-bold">{setup.secret.match(/.{1,4}/g)?.join(' ')}</code>
      </p>
      <label className="flex flex-col gap-2">
        {t('secondStep.enterCode')}
        <input
          autoComplete="one-time-code"
          inputMode="numeric"
          className={INPUT_CLASSES}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
      </label>
      {errorKey ? <Notice tone="error">{t(errorKey)}</Notice> : null}
      <Button type="submit" size="compact" disabled={sending || code.trim() === ''}>
        {t('secondStep.finish')}
      </Button>
    </form>
  );
}

function RecoveryCodes({ codes, onSaved }: { codes: readonly string[]; onSaved: () => void }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
    } catch {
      // The codes stay on the screen and can be written down.
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Notice tone="success">{t('secondStep.isOn')}</Notice>
      <p>{t('secondStep.saveCodes')}</p>
      <ul aria-label={t('secondStep.recoveryCodes')} className="grid gap-2 sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code} className="rounded-xl bg-surface-muted px-3 py-2 font-mono">
            {code}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button size="compact" variant="secondary" onClick={() => void copy()}>
          {t(copied ? 'secondStep.copied' : 'secondStep.copy')}
        </Button>
        <Button size="compact" onClick={onSaved}>
          {t('secondStep.saved')}
        </Button>
      </div>
    </div>
  );
}
