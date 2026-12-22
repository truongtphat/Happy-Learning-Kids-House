import { Icon } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import { NunuPicture } from '../../shared/ui/NunuPicture';

export type LessonStoneProps = {
  number: number;
  title: string;
  stars: number;
  finished: boolean;
  isNext: boolean;
  /** Nunu stands on the inner side of the stone, so it is never cut off by the screen edge. */
  nunuSide: 'left' | 'right';
  onOpen: () => void;
};

const MAX_STARS = 3;

export function LessonStone({
  number,
  title,
  stars,
  finished,
  isNext,
  nunuSide,
  onOpen,
}: LessonStoneProps) {
  const { t } = useTranslation();
  const label = `${number}. ${t('island.lessonLabel', { title, count: stars })}`;
  return (
    <button
      type="button"
      aria-label={isNext ? `${label}. ${t('island.youAreHere')}` : label}
      onClick={onOpen}
      className="group relative flex w-full touch-manipulation flex-col items-center gap-1 rounded-[28px] pt-1 text-center focus-visible:outline-3 focus-visible:outline-primary"
    >
      {/* The space keeps the visible text "2 Letters", which the label must contain (WCAG 2.5.3). */}
      <span
        className={`grid size-22 place-items-center rounded-full border-3 border-b-8 font-heading text-[2.1rem] font-semibold leading-none transition-transform group-active:translate-y-1 motion-reduce:transition-none motion-reduce:group-active:translate-y-0 ${stoneColors(isNext, finished)}`}
      >
        {isNext ? <Icon name="play" size={44} /> : number}
      </span>{' '}
      {isNext ? (
        <NunuPicture
          pose="point"
          label=""
          className={`pointer-events-none absolute -top-3 h-auto w-13 sm:w-16 ${
            nunuSide === 'left'
              ? 'right-[calc(50%+1.9rem)]'
              : 'left-[calc(50%+1.9rem)] -scale-x-100'
          }`}
        />
      ) : null}
      {stars > 0 ? (
        <span aria-hidden="true" className="flex gap-0.5 rounded-lg bg-paper px-1">
          {Array.from({ length: MAX_STARS }, (_, index) => (
            <Icon
              key={index}
              name="star"
              className={index < stars ? 'text-reward' : 'text-border'}
            />
          ))}
        </span>
      ) : null}
      <span className="max-w-full text-balance break-words rounded-lg bg-paper px-1 font-heading text-xl font-semibold leading-[1.2]">
        {title}
      </span>
    </button>
  );
}

function stoneColors(isNext: boolean, finished: boolean): string {
  if (isNext) return 'border-primary bg-primary text-white';
  if (finished) {
    return 'border-reward bg-[color-mix(in_srgb,var(--color-reward)_30%,var(--color-card))]';
  }
  return 'border-border bg-card';
}
