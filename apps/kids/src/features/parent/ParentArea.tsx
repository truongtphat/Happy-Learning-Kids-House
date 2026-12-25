import { Button, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { AuthScreen } from './AuthScreen';
import { chooseChild } from './choose-child';
import { ParentGate } from './ParentGate';
import { ParentTabs } from './ParentTabs';
import { restore, useSession } from './session';
import { Panel } from './shared/Panel';
import { signOut, type SignOutLosses } from './sign-out';

export function ParentArea() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession();
  const [gatePassed, setGatePassed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [losses, setLosses] = useState<SignOutLosses>();

  useEffect(() => {
    if (gatePassed && session.status === 'unknown') void restore();
  }, [gatePassed, session.status]);

  if (!gatePassed) {
    return <ParentGate onPass={() => setGatePassed(true)} onCancel={() => navigate('/')} />;
  }

  async function leave(discardUnsaved: boolean) {
    setSigningOut(true);
    try {
      const result = await signOut({ discardUnsaved });
      setLosses(result === 'signedOut' ? undefined : result);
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
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void leave(false)}
                disabled={signingOut}
              >
                {t('account.logout')}
              </Button>
            ) : undefined
          }
        />
      }
    >
      {signedIn && losses ? (
        <div role="alert" className="flex flex-col gap-3 rounded-3xl bg-retry-soft p-5 text-lg">
          {losses.unsavedProgress ? <p>{t('account.unsavedProgress')}</p> : null}
          {losses.drawings > 0 ? <p>{t('signOut.drawings', { count: losses.drawings })}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setLosses(undefined)}>
              {t('account.staySignedIn')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void leave(true)}
              disabled={signingOut}
            >
              {t(losses.drawings > 0 ? 'signOut.deleteDrawings' : 'account.logoutAnyway')}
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
        <Panel className="m-auto w-full max-w-md text-lg">
          <AuthScreen />
          <div className="flex flex-col border-t border-border pt-4">
            <Button size="sm" variant="ghost" onClick={() => navigate('/open')}>
              {t('open.haveCode')}
            </Button>
          </div>
        </Panel>
      ) : null}
    </ScreenFrame>
  );
}
