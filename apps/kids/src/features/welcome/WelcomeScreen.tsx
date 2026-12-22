import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { changeLanguage } from '../../shared/i18n/i18n';

export function WelcomeScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="font-heading text-4xl md:text-5xl">{t('welcome.title')}</h1>
      <p className="text-xl md:text-2xl text-ink-soft">{t('welcome.subtitle')}</p>
      <Button size="lg" icon={<Icon name="play" />} onClick={() => navigate('/map')}>
        {t('welcome.start')}
      </Button>
      <Button variant="secondary" onClick={() => navigate('/parent')}>
        {t('welcome.parentArea')}
      </Button>
      <Button
        variant="secondary"
        onClick={() => changeLanguage(i18n.language === 'en' ? 'vi' : 'en')}
      >
        {t('welcome.switchLanguage')}
      </Button>
    </main>
  );
}
