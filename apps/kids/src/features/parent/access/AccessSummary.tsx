import { Button } from '@dreamylearn/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PassForm } from './PassForm';
import { PassStatus } from './PassStatus';
import { openPassEnd, useChildPass } from './use-child-pass';

type AccessSummaryProps = { child: { id: string; nickname: string } };

/** The end date of a child's access, next to their progress, with the way to change it. */
export function AccessSummary({ child }: AccessSummaryProps) {
  const { t } = useTranslation();
  const { pass, setPass, errorKey, setErrorKey } = useChildPass(child.id);
  const [changing, setChanging] = useState(false);

  return (
    <>
      {errorKey ? (
        <p role="alert" className="text-retry">
          {t(errorKey)}
        </p>
      ) : null}
      {pass ? (
        <>
          <PassStatus pass={pass} />
          <Button
            size="sm"
            variant="secondary"
            className="self-start"
            aria-expanded={changing}
            onClick={() => setChanging(!changing)}
          >
            {openPassEnd(pass)
              ? t('access.change')
              : t('access.openFor', { nickname: child.nickname })}
          </Button>
        </>
      ) : null}
      {changing ? (
        <PassForm
          childId={child.id}
          onOpened={(opened) => {
            setPass(opened);
            setErrorKey(undefined);
            setChanging(false);
          }}
        />
      ) : null}
    </>
  );
}
