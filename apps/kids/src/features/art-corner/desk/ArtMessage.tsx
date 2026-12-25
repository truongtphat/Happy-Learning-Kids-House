import { Button, Icon, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

type ArtMessageProps = { text: string; onBack: () => void; onRetry?: () => void };

export function ArtMessage({ text, onBack, onRetry }: ArtMessageProps) {
  const { t } = useTranslation();
  return (
    <ScreenFrame topBar={<TopBar backLabel={t('nav.back')} onBack={onBack} />}>
      <div className="flex flex-col items-center gap-6">
        <p role="status" className="text-center text-xl text-ink-soft">
          {text}
        </p>
        {onRetry ? (
          <Button size="lg" icon={<Icon name="again" />} onClick={onRetry}>
            {t('common.retry')}
          </Button>
        ) : null}
      </div>
    </ScreenFrame>
  );
}
