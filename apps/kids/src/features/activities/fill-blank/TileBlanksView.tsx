import { localize } from '@dreamylearn/language';
import {
  type FillBlankActivity,
  type FillBlankAnswer,
  isBlankRight,
} from '@dreamylearn/lesson-schema';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ItemPicture } from '../shared/ItemPicture';
import { placeMark, TILE_CLASSES } from '../shared/place-tile';
import { PlaceMarkBadge } from '../shared/PlaceMarkBadge';
import { useDrag } from '../shared/use-drag';
import { BLANK_TEXT_CLASSES, blankClasses, blankWidth } from './blank-classes';
import { tilesFor, usedTileIds, withoutBlank } from './blank-tiles';
import { BlankSentence } from './BlankSentence';

export function TileBlanksView({
  activity,
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<FillBlankActivity, FillBlankAnswer>) {
  const { t } = useTranslation();
  const { input, text, blanks, image } = activity;
  const locked = result === 'correct';
  const tiles = useMemo(() => tilesFor(activity, contentLanguage), [activity, contentLanguage]);
  const usedIds = usedTileIds(tiles, answer);
  const width = blankWidth(tiles.map((tile) => tile.text));

  const { heldId, isDragged, itemProps, placeHeld } = useDrag({
    locked,
    onPlace: (tileId, blankId) => {
      const tile = tiles.find(({ id }) => id === tileId);
      if (tile) onAnswerChange({ ...answer, [blankId]: tile.text });
    },
  });

  function handleBlankClick(blankId: string) {
    if (placeHeld(blankId)) return;
    if (answer[blankId] !== undefined) onAnswerChange(withoutBlank(answer, blankId));
  }

  function renderBlank(blankId: string) {
    const blank = blanks.find(({ id }) => id === blankId);
    if (!blank) return null;
    const given = answer[blankId];
    const isRight = isBlankRight(input, blank, given, contentLanguage);
    const mark = given === undefined ? 'none' : placeMark(result, isRight);
    const name = given ?? t('activities.emptyBlank');
    return (
      <button
        type="button"
        data-target-id={blankId}
        aria-label={mark === 'retry' ? `${name}. ${t('lesson.tryAgain')}` : name}
        disabled={locked}
        onClick={() => handleBlankClick(blankId)}
        style={{ minWidth: width }}
        className={`${blankClasses(given !== undefined, mark)} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
      >
        {given}
        <PlaceMarkBadge mark={mark} small />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-[clamp(0.75rem,4cqh,2rem)] sideways-phone:gap-1.5">
      <div className="flex flex-col items-center justify-center gap-2 sideways-phone:flex-row sideways-phone:gap-6">
        {image ? <ItemPicture item={{ label: text, image }} assetUrl={assetUrl} size="lg" /> : null}
        <BlankSentence text={localize(text, contentLanguage)} renderBlank={renderBlank} />
      </div>
      <div className="flex flex-wrap justify-center gap-2 md:gap-3 sideways-phone:gap-1.5">
        {tiles.map((tile) => {
          const isUsed = usedIds.has(tile.id);
          return (
            <button
              key={tile.id}
              type="button"
              {...itemProps(tile.id)}
              disabled={locked || isUsed}
              className={`${TILE_CLASSES} ${BLANK_TEXT_CLASSES} min-h-15 min-w-16 touch-none border-b-[6px] px-4 md:min-w-20 sideways-phone:min-h-14 sideways-phone:border-b-4 sideways-phone:px-3 ${
                heldId === tile.id ? 'border-primary bg-primary-soft' : 'border-border bg-card'
              } ${isUsed ? 'opacity-35' : ''} ${isDragged(tile.id) ? 'z-10 shadow-soft' : ''}`}
            >
              {tile.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
