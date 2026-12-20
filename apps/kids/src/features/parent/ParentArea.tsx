import { Button, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { AuthScreen } from './AuthScreen';
import { chooseChild } from './choose-child';
import { ParentGate } from './ParentGate';
import { ParentTabs } from './ParentTabs';
import { logout, restore, useSession } from './session';

export function ParentArea() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession();
  const [gatePassed, setGatePassed] = useState(false);

  useEffect(() => {
    if (gatePassed && session.status === 'unknown') void restore();
  }, [gatePassed, session.status]);

  if (!gatePassed) {
    return <ParentGate onPass={() => setGatePassed(true)} onCancel={() => navigate('/')} />;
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
              <Button variant="ghost" onClick={() => void logout()}>
                {t('account.logout')}
              </Button>
            ) : undefined
          }
        />
      }
    >
      {session.status === 'unknown' ? <p className="text-lg">{t('account.loading')}</p> : null}
      {session.status === 'signedIn' ? (
        <ParentTabs
          onPlay={(childId) => void chooseChild(childId).then(() => navigate('/map'))}
          onAccountDeleted={() => navigate('/')}
        />
      ) : null}
      {session.status === 'signedOut' ? <AuthScreen /> : null}
    </ScreenFrame>
  );
}
