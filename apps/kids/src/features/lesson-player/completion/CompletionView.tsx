import { Button, Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { WORLD_MAP_ART } from '../../../shared/ui/art';
import { ArtImage } from '../../../shared/ui/ArtImage';
import { NunuPicture } from '../../../shared/ui/NunuPicture';
import { type RewardSlug, StickerPicture } from '../../rewards';
import { StarRow } from './StarRow';

export type CompletionViewProps = {
  stars: number;
  maxStars: number;
  newStickers?: readonly RewardSlug[];
  backLabel: string;
  onBack: () => void;
  onNextLesson?: () => void;
};

export function CompletionView({
  stars,
  maxStars,
  newStickers = [],
  backLabel,
  onBack,
  onNextLesson,
}: CompletionViewProps) {
  const { t } = useTranslation();
  const hasSticker = newStickers.length > 0;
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
        className={`z-10 -mb-5 mt-6 w-auto ${
          hasSticker ? 'h-[clamp(7rem,27dvh,20rem)]' : 'h-[clamp(10rem,38dvh,20rem)]'
        }`}
      />
      <div className="flex w-full max-w-2xl flex-col items-center gap-4 rounded-t-[36px] bg-card px-6 pb-7 pt-9 text-center shadow-soft short:gap-2 short:pb-5 short:pt-7">
        <h1 className="font-heading text-4xl md:text-5xl">{t('completion.title')}</h1>
        <StarRow
          stars={stars}
          max={maxStars}
          label={t('completion.stars', { count: stars, max: maxStars })}
          animate
        />
        {/* Always present, so a screen reader announces the sticker when it appears. */}
        <div role="status" className={hasSticker ? '' : 'sr-only'}>
          {hasSticker ? <NewStickers slugs={newStickers} /> : null}
        </div>
        <div className="flex w-full flex-col-reverse gap-3 pt-2 sm:flex-row">
          <Button
            size="lg"
            variant={onNextLesson ? 'secondary' : 'primary'}
            icon={<Icon name="map" />}
            className="flex-1"
            onClick={onBack}
          >
            {backLabel}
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

function NewStickers({ slugs }: { slugs: readonly RewardSlug[] }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-3xl bg-surface-muted px-5 py-2">
      <p className="font-heading text-[1.4rem] font-semibold leading-tight">
        {t('completion.newSticker')}
      </p>
      <ul className="flex justify-center gap-5">
        {slugs.map((slug) => (
          <li key={slug} className="flex items-center gap-2.5 text-left text-xl leading-tight">
            <StickerPicture slug={slug} className="h-16" />
            {t(`rewards.names.${slug}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
