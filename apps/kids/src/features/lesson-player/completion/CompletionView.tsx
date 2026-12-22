import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { WORLD_MAP_ART } from '../../../shared/ui/art';
import { ArtImage } from '../../../shared/ui/ArtImage';
import { NunuPicture } from '../../../shared/ui/NunuPicture';
import { StarRow } from './StarRow';

export type CompletionViewProps = {
  stars: number;
  maxStars: number;
  onBack: () => void;
  onNextLesson?: () => void;
};

export function CompletionView({ stars, maxStars, onBack, onNextLesson }: CompletionViewProps) {
  const { t } = useTranslation();
  return (
    <main className="relative isolate flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col items-center justify-end overflow-hidden">
      <ArtImage
        art={WORLD_MAP_ART}
        alt=""
        sizes="100vw"
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <NunuPicture
        pose="clap"
        label={t('completion.nunuLabel')}
        className="z-10 -mb-5 mt-6 h-[clamp(10rem,38dvh,20rem)] w-auto"
      />
      <div className="flex w-full max-w-2xl flex-col items-center gap-4 rounded-t-[36px] bg-card px-6 pb-7 pt-9 text-center shadow-soft short:gap-2 short:pb-5 short:pt-7">
        <h1 className="font-heading text-4xl md:text-5xl">{t('completion.title')}</h1>
        <StarRow
          stars={stars}
          max={maxStars}
          label={t('completion.stars', { count: stars, max: maxStars })}
          animate
        />
        <div className="flex w-full flex-col-reverse gap-3 pt-2 sm:flex-row">
          <Button
            size="lg"
            variant={onNextLesson ? 'secondary' : 'primary'}
            icon={<Icon name="map" />}
            className="flex-1"
            onClick={onBack}
          >
            {t('completion.continue')}
          </Button>
          {onNextLesson ? (
            <Button
              size="lg"
              icon={<Icon name="next" />}
              className="flex-1"
              onClick={onNextLesson}
              autoFocus
            >
              {t('completion.nextLesson')}
            </Button>
          ) : null}
        </div>
      </div>
    </main>
  );
}
