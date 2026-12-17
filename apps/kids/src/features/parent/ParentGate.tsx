import { Button } from '@dreamylearn/ui';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { checkGateAnswer, createGateChallenge, type GateChallenge } from './parent-gate';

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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="font-heading text-3xl">{t('gate.title')}</h1>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-lg">{t('gate.question', { a: challenge.a, b: challenge.b })}</p>
        <label className="flex flex-col gap-2 text-base">
          {t('gate.answerLabel')}
          <input
            className="min-h-11 rounded-md border border-border px-3 text-lg"
            inputMode="numeric"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
        </label>
        {wrong ? (
          <p role="alert" className="text-base text-retry">
            {t('gate.wrong')}
          </p>
        ) : null}
        <Button type="submit" size="md">
          {t('gate.submit')}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          {t('gate.cancel')}
        </Button>
      </form>
    </main>
  );
}
