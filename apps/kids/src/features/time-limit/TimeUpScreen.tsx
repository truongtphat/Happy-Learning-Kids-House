import { Button, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { ArtPlaceholder } from '../../shared/ui/ArtPlaceholder';

export function TimeUpScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <ScreenFrame topBar={<TopBar />}>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <ArtPlaceholder label={t('timeUp.nunuLabel')} className="h-32 w-32" />
        <h2 className="font-heading text-3xl">{t('timeUp.title')}</h2>
        <p className="text-xl">{t('timeUp.message')}</p>
        <Button size="lg" icon="🏠" onClick={() => navigate('/')}>
          {t('timeUp.home')}
        </Button>
      </div>
    </ScreenFrame>
  );
}
