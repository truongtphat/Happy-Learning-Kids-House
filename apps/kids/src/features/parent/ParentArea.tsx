import { Button, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { AuthScreen } from './AuthScreen';
import { chooseChild } from './choose-child';
import { ParentGate } from './ParentGate';
import { ParentTabs } from './ParentTabs';
import { restore, useSession } from './session';
import { signOut } from './sign-out';

export function ParentArea() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession();
  const [gatePassed, setGatePassed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [unsavedProgress, setUnsavedProgress] = useState(false);

  useEffect(() => {
    if (gatePassed && session.status === 'unknown') void restore();
  }, [gatePassed, session.status]);

  if (!gatePassed) {
    return <ParentGate onPass={() => setGatePassed(true)} onCancel={() => navigate('/')} />;
  }

  async function leave(discardUnsaved: boolean) {
    setSigningOut(true);
    try {
      setUnsavedProgress((await signOut({ discardUnsaved })) === 'unsavedProgress');
    } finally {
      setSigningOut(false);
    }
  }

  const signedIn = session.status === 'signedIn';

  return (
    <ScreenFrame
      topBar={
        <TopBar
          title={t('account.title')}
          backLabel={t('nav.back')}
          onBack={() => navigate('/')}
          end={
            signedIn ? (
              <Button variant="ghost" onClick={() => void leave(false)} disabled={signingOut}>
                {t('account.logout')}
              </Button>
            ) : undefined
          }
        />
      }
    >
      {signedIn && unsavedProgress ? (
        <div role="alert" className="mb-6 flex flex-col gap-3 rounded-md bg-surface-muted p-4">
          <p>{t('account.unsavedProgress')}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setUnsavedProgress(false)}>{t('account.staySignedIn')}</Button>
            <Button variant="ghost" onClick={() => void leave(true)} disabled={signingOut}>
              {t('account.logoutAnyway')}
            </Button>
          </div>
        </div>
      ) : null}
      {session.status === 'unknown' ? <p className="text-lg">{t('account.loading')}</p> : null}
      {session.status === 'signedIn' ? (
        <ParentTabs
          onPlay={(childId) => void chooseChild(childId).then(() => navigate('/map'))}
          onAccountDeleted={() => navigate('/')}
        />
      ) : null}
      {session.status === 'signedOut' ? (
        <div className="flex flex-col gap-6">
          <AuthScreen />
          <Button variant="ghost" onClick={() => navigate('/open')}>
            {t('open.haveCode')}
          </Button>
        </div>
      ) : null}
    </ScreenFrame>
  );
}
