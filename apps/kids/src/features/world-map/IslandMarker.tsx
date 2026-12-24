import { Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

export type IslandMarkerProps = {
  name: string;
  /** Left out for an island that is not open yet. */
  stars?: number;
  /** Open, but without stars, like the Art corner. */
  noStars?: boolean;
  current?: boolean;
  /** One short line: for a place too small for its name and stars. The name is still read with the stars. */
  compact?: boolean;
  onPress: () => void;
};

export function IslandMarker({
  name,
  stars,
  noStars = false,
  current = false,
  compact = false,
  onPress,
}: IslandMarkerProps) {
  const { t } = useTranslation();
  const live = noStars || stars !== undefined;
  const detail = stars === undefined ? t('map.comingSoon') : t('map.stars', { count: stars });
  return (
    <button
      type="button"
      aria-label={noStars ? name : `${name}, ${detail}`}
      onClick={onPress}
      className="group flex h-full w-full touch-manipulation items-end justify-center rounded-[36px] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-primary"
    >
      <span
        className={`flex min-h-14 items-center justify-center gap-x-2 rounded-[22px] border-2 bg-card px-3 py-1 font-heading font-semibold leading-tight shadow-soft transition-transform group-active:scale-95 motion-reduce:transition-none motion-reduce:group-active:scale-100 md:px-5 ${
          live ? 'text-xl md:text-2xl' : 'text-xl text-ink-soft'
        } ${compact ? 'shrink-0 whitespace-nowrap short:text-xl' : 'max-w-full flex-wrap'} ${current ? 'border-primary' : 'border-transparent'}`}
      >
        {live ? null : <Icon name="sprout" className="text-success" />}
        {/* The space keeps the visible text "Math 3", which the label must contain (WCAG 2.5.3). */}
        <span>{name}</span>{' '}
        {live && !compact && !noStars ? (
          <span className="flex items-center gap-1">
            <Icon name="star" className="text-reward" />
            {stars}
          </span>
        ) : null}
      </span>
    </button>
  );
}
