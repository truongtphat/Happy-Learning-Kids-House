import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { toLocalDate } from '../../../shared/date/local-date';
import { ADULT_INPUT } from '../../../shared/ui/adult-input';
import { MAX_PASS_DAYS, type PassChoice, passEnd } from '../../access/access-state';
import { PassLengthPicker } from '../../access/PassLengthPicker';
import { Field } from '../shared/Field';
import { type AccessPass, openPass } from './access-api';

type PassFormProps = { childId: string; onOpened: (pass: AccessPass) => void };

export function PassForm({ childId, onOpened }: PassFormProps) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<PassChoice>(() => ({
    length: 'month',
    date: toLocalDate(new Date()),
  }));
  const [password, setPassword] = useState('');
  const [errorKey, setErrorKey] = useState<string>();
  const [saving, setSaving] = useState(false);
  const endsAt = passEnd(choice, MAX_PASS_DAYS);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endsAt) return;
    setSaving(true);
    const result = await openPass(childId, endsAt, password);
    setSaving(false);
    setPassword('');
    if (result.ok) onOpened(result.data);
    else setErrorKey(result.errorKey);
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-4 rounded-2xl bg-surface-muted p-4"
    >
      <PassLengthPicker
        lengths={['today', 'week', 'month', 'date']}
        maxDays={MAX_PASS_DAYS}
        choice={choice}
        onChange={setChoice}
      />
      <Field label={t('access.password')}>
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
      <Button size="sm" type="submit" disabled={saving || !endsAt || password === ''}>
        {t('access.save')}
      </Button>
    </form>
  );
}
