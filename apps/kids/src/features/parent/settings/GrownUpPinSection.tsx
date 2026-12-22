import { Button } from '@dreamylearn/ui';
import { type FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PIN_LENGTH } from '../../access/access-state';
import { getGrownUpPin, setGrownUpPin } from '../access/access-api';

export function GrownUpPinSection() {
  const { t } = useTranslation();
  const [isSet, setIsSet] = useState(false);
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [saved, setSaved] = useState(false);
  const [errorKey, setErrorKey] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    void getGrownUpPin().then((result) => {
      if (mounted && result.ok) setIsSet(result.data.isSet);
    });
    return () => {
      mounted = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const result = await setGrownUpPin(pin, password);
    setSaving(false);
    setPassword('');
    setSaved(result.ok);
    setErrorKey(result.ok ? undefined : result.errorKey);
    if (!result.ok) return;
    setPin('');
    setIsSet(true);
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="grown-up-pin-title">
      <h3 id="grown-up-pin-title" className="font-heading text-xl">
        {t('grownUpPin.title')}
      </h3>
      <p className="text-ink-soft">{t('grownUpPin.help')}</p>
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          {t(isSet ? 'grownUpPin.new' : 'grownUpPin.choose')}
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={PIN_LENGTH}
            className="min-h-11 rounded-md border border-border px-3"
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
          />
        </label>
        <label className="flex flex-col gap-2">
          {t('grownUpPin.password')}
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
        {saved ? <p role="status">{t('grownUpPin.saved')}</p> : null}
        <Button
          type="submit"
          variant="secondary"
          disabled={saving || pin.length < PIN_LENGTH || password === ''}
        >
          {t('grownUpPin.save')}
        </Button>
      </form>
    </section>
  );
}
