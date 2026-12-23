import { Button } from '@dreamylearn/ui';
import { type FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ADULT_INPUT } from '../../../shared/ui/adult-input';
import { PIN_LENGTH } from '../../access/access-state';
import { getGrownUpPin, setGrownUpPin } from '../access/access-api';
import { Field } from '../shared/Field';
import { Panel } from '../shared/Panel';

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
    <Panel title={t('grownUpPin.title')} titleId="grown-up-pin-title" region>
      <p className="text-ink-soft">{t('grownUpPin.help')}</p>
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
        <Field label={t(isSet ? 'grownUpPin.new' : 'grownUpPin.choose')}>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={PIN_LENGTH}
            className={ADULT_INPUT}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
          />
        </Field>
        <Field label={t('grownUpPin.password')}>
          <input
            type="password"
            autoComplete="current-password"
            className={ADULT_INPUT}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        {errorKey ? (
          <p role="alert" className="text-retry">
            {t(errorKey)}
          </p>
        ) : null}
        {saved ? <p role="status">{t('grownUpPin.saved')}</p> : null}
        <Button
          size="sm"
          type="submit"
          variant="secondary"
          disabled={saving || pin.length < PIN_LENGTH || password === ''}
        >
          {t('grownUpPin.save')}
        </Button>
      </form>
    </Panel>
  );
}
