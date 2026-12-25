import { Button, Icon, ProgressSteps } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

type LessonTopBarProps = {
  total: number;
  /** Number of the question on the screen, from 1. */
  current: number;
  done: number;
  onPicture: boolean;
  onBack?: () => void;
};

export function LessonTopBar({ total, current, done, onPicture, onBack }: LessonTopBarProps) {
  const { t } = useTranslation();
  return (
    <>
      <Button
        variant="secondary"
        icon={<Icon name="back" />}
        // Leaves room for six steps beside it on a small phone, also in Vietnamese.
        className="whitespace-nowrap max-md:px-4"
        onClick={onBack}
      >
        {t('nav.back')}
      </Button>
      <ProgressSteps
        total={total}
        onPicture={onPicture}
        done={done}
        label={t('lesson.progress', { current, total })}
      />
    </>
  );
}
