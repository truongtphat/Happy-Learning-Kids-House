import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ADULT_CODE_INPUT } from '../../shared/ui/adult-input';
import { checkGateAnswer, createGateChallenge, type GateChallenge } from './parent-gate';
import { Field } from './shared/Field';

type ParentGateProps = {
  onPass: () => void;
  onCancel: () => void;
  random?: () => number;
};

export function ParentGate({ onPass, onCancel, random = Math.random }: ParentGateProps) {
  const { t } = useTranslation();
  const [challenge, setChallenge] = useState<GateChallenge>(() => createGateChallenge(random));
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checkGateAnswer(challenge, input)) {
      onPass();
      return;
    }
    setWrong(true);
    setInput('');
    setChallenge(createGateChallenge(random));
  }

  return (
    <main className="flex min-h-dvh p-4">
      <div className="m-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 text-lg sm:p-8">
        <h1 className="font-heading text-3xl font-semibold leading-tight">{t('gate.title')}</h1>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <p className="text-xl">{t('gate.question', { a: challenge.a, b: challenge.b })}</p>
          <Field label={t('gate.answerLabel')}>
            <input
              className={ADULT_CODE_INPUT}
              inputMode="numeric"
              autoComplete="off"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
          </Field>
          {wrong ? (
            <p role="alert" className="text-retry">
              {t('gate.wrong')}
            </p>
          ) : null}
          <Button type="submit">{t('gate.submit')}</Button>
          <Button variant="secondary" onClick={onCancel}>
            {t('gate.cancel')}
          </Button>
        </form>
      </div>
    </main>
  );
}
