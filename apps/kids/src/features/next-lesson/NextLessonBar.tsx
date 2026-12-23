import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

export type NextLessonBarProps = {
  lessonTitle: string;
  /** Left out where the screen already says which island it is. */
  islandName?: string;
  onPlay: () => void;
};

export function NextLessonBar({ lessonTitle, islandName, onPlay }: NextLessonBarProps) {
  const { t } = useTranslation();
  return (
    <footer className="flex min-h-27 items-center justify-center gap-4 rounded-t-[24px] bg-card px-5 py-3 shadow-soft sm:gap-12 short:min-h-22 short:py-2">
      <div className="min-w-0 flex-1 sm:flex-none">
        <p className="text-xl leading-snug text-ink-soft">
          {islandName ? `${t('map.nextUp')} · ${islandName}` : t('map.nextUp')}
        </p>
        <p className="break-words font-heading text-2xl font-semibold leading-tight md:text-[1.75rem]">
          {lessonTitle}
        </p>
      </div>
      <Button size="lg" icon={<Icon name="play" />} className="shrink-0 sm:px-10" onClick={onPlay}>
        {t('island.play')}
      </Button>
    </footer>
  );
}
