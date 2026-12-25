import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PasswordForm } from './PasswordForm';
import { type SecondStepSetup as Setup, startSetup } from './second-step';
import { SecondStepForm } from './SecondStepForm';
import { SecondStepSetup } from './SecondStepSetup';
import { loadRole, TICKET_ENDED } from './session';

type Step =
  | { name: 'password'; errorKey?: string }
  | { name: 'code'; ticket: string }
  | { name: 'setup'; ticket: string; setup: Setup };

/** Password, then the second step if needed. The page around it decides what comes afterwards. */
export function SignInSteps({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>({ name: 'password' });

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
    if (result.ok) onDone();
    else setStep({ name: 'password', errorKey: result.errorKey });
  }

  if (step.name === 'password') {
    return (
      <PasswordForm
        key={step.errorKey}
        startErrorKey={step.errorKey}
        onDone={({ next }) => {
          if (!next) onDone();
          else if (next.step === 'setup') void openSetup(next.ticket);
          else setStep({ name: 'code', ticket: next.ticket });
        }}
      />
    );
  }

  return (
    <>
      <h2 className="mb-3 font-heading text-xl font-semibold">{t('secondStep.title')}</h2>
      {step.name === 'code' ? (
        <SecondStepForm
          ticket={step.ticket}
          onDone={onDone}
          onTicketEnded={() => setStep({ name: 'password', errorKey: TICKET_ENDED })}
        />
      ) : (
        <SecondStepSetup
          setup={step.setup}
          ticket={step.ticket}
          onDone={() => void finishSetup()}
        />
      )}
    </>
  );
}
