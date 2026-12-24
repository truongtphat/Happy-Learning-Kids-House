import { Button, Icon, ScreenFrame } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

type LessonLoadErrorProps = {
  /** Files of this app are gone because a newer one is there: starting again gets it. */
  canRestart?: boolean;
  onBackToMap?: () => void;
};

export function LessonLoadError({ canRestart = false, onBackToMap }: LessonLoadErrorProps) {
  const { t } = useTranslation();
  return (
    <ScreenFrame
      actionBar={
        <div className="flex flex-wrap justify-center gap-3">
          {onBackToMap ? (
            <Button
              size="lg"
              variant={canRestart ? 'secondary' : 'primary'}
              icon={<Icon name="map" />}
              onClick={onBackToMap}
            >
              {t('common.backToMap')}
            </Button>
          ) : null}
          {canRestart ? (
            <Button size="lg" icon={<Icon name="again" />} onClick={() => window.location.reload()}>
              {t('lesson.update')}
            </Button>
          ) : null}
        </div>
      }
    >
      <p className="text-center text-xl">{t('lesson.loadError')}</p>
    </ScreenFrame>
  );
}
