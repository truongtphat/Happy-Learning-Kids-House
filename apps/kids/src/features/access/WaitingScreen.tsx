import { Button, Icon } from '@dreamylearn/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { QuietScreen } from '../../shared/ui/QuietScreen';
import { getAccessState } from './access-store';

const CHECK_EVERY_MS = 60_000;

/** The pass has ended. An adult can renew here, or from their own device while this one is online. */
export function WaitingScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function continueWhenOpen() {
      const state = await getAccessState();
      if (mounted && state !== 'closed') navigate('/map', { replace: true });
    }
    async function checkWithServer() {
      if (document.visibilityState !== 'visible') return;
      const { runSync } = await import('../sync/run-sync');
      await runSync();
      await continueWhenOpen();
    }

    void continueWhenOpen();
    void checkWithServer();
    const timer = setInterval(() => void checkWithServer(), CHECK_EVERY_MS);
    const check = () => void checkWithServer();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    return () => {
      mounted = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
    };
  }, [navigate]);

  return (
    <QuietScreen
      pose="stand"
      nunuLabel={t('waiting.nunuLabel')}
      title={t('waiting.title')}
      message={t('waiting.message')}
    >
      <Button size="lg" icon={<Icon name="adult" />} onClick={() => navigate('/renew')}>
        {t('waiting.grownUp')}
      </Button>
    </QuietScreen>
  );
}
