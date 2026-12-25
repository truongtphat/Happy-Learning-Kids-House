import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { Panel } from '../../shared/ui/Panel';
import { PasswordForm } from './PasswordForm';
import { type SecondStepSetup as Setup, startSetup } from './second-step';
import { SecondStepForm } from './SecondStepForm';
import { SecondStepSetup } from './SecondStepSetup';
import { loadRole, TICKET_ENDED } from './session';

type Step =
  | { name: 'password'; errorKey?: string }
  | { name: 'code'; ticket: string }
  | { name: 'setup'; ticket: string; setup: Setup };

export function SignInScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>({ name: 'password' });

  const enter = () => navigate('/', { replace: true });
  const startAgain = () => setStep({ name: 'password', errorKey: TICKET_ENDED });

  async function openSetup(ticket: string) {
    const result = await startSetup(ticket);
    setStep(
      result.ok
        ? { name: 'setup', ticket, setup: result.data }
        : { name: 'password', errorKey: result.errorKey },
    );
  }

  async function finishSetup() {
    const result = await loadRole();
    if (result.ok) enter();
    else setStep({ name: 'password', errorKey: result.errorKey });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <Panel>
        <div className="mb-5 flex items-center gap-3">
          <img src="/icon-192.png" alt="" className="size-12 rounded-xl" />
          <h1 className="font-heading text-2xl font-semibold">
            {t(step.name === 'password' ? 'signIn.title' : 'secondStep.title')}
          </h1>
        </div>
        {step.name === 'password' ? (
          <PasswordForm
            key={step.errorKey}
            startErrorKey={step.errorKey}
            onDone={({ next }) => {
              if (!next) enter();
              else if (next.step === 'setup') void openSetup(next.ticket);
              else setStep({ name: 'code', ticket: next.ticket });
            }}
          />
        ) : null}
        {step.name === 'code' ? (
          <SecondStepForm ticket={step.ticket} onDone={enter} onTicketEnded={startAgain} />
        ) : null}
        {step.name === 'setup' ? (
          <SecondStepSetup
            setup={step.setup}
            ticket={step.ticket}
            onDone={() => void finishSetup()}
          />
        ) : null}
      </Panel>
    </main>
  );
}
