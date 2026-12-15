import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { changeLanguage } from '../../shared/i18n/i18n';

export function DashboardScreen() {
  const { t, i18n } = useTranslation();

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col items-start justify-center gap-6 p-6">
      <h1 className="font-heading text-3xl">{t('dashboard.title')}</h1>
      <p className="text-xl text-ink-soft">{t('dashboard.empty')}</p>
      <Button
        variant="secondary"
        onClick={() => changeLanguage(i18n.language === 'en' ? 'vi' : 'en')}
      >
        {t('dashboard.switchLanguage')}
      </Button>
    </main>
  );
}
