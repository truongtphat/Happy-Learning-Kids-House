import { Button } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { ArtPlaceholder } from '../../../shared/ui/ArtPlaceholder';
import { StarRow } from './StarRow';

export function CompletionView({ stars, maxStars }: { stars: number; maxStars: number }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <ArtPlaceholder label={t('completion.nunuLabel')} className="h-32 w-32" />
      <h2 className="font-heading text-4xl md:text-5xl">{t('completion.title')}</h2>
      <StarRow
        stars={stars}
        max={maxStars}
        label={t('completion.stars', { count: stars, max: maxStars })}
        animate
      />
    </div>
  );
}

export function CompletionAction({ onContinue }: { onContinue: () => void }) {
  const { t } = useTranslation();
  return (
    <Button size="lg" icon="→" onClick={onContinue}>
      {t('completion.continue')}
    </Button>
  );
}
