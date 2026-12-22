import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { QuietScreen } from '../../shared/ui/QuietScreen';

export function TimeUpScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <QuietScreen
      pose="sleep"
      nunuLabel={t('timeUp.nunuLabel')}
      title={t('timeUp.title')}
      message={t('timeUp.message')}
    >
      <Button size="lg" icon={<Icon name="home" />} onClick={() => navigate('/')}>
        {t('timeUp.home')}
      </Button>
    </QuietScreen>
  );
}
