import type { SequenceActivity } from '@dreamylearn/lesson-schema';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { itemName } from '../shared/item-name';
import { ItemFace } from '../shared/ItemFace';
import { labelSize } from '../shared/label-size';
import { PLACE_MARK_CLASSES, placeMark, rowClasses, TILE_CLASSES } from '../shared/place-tile';
import { PlaceMarkBadge } from '../shared/PlaceMarkBadge';
import { seededShuffle } from '../shared/seeded-shuffle';

export function SequenceView({
  activity,
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<SequenceActivity, string[]>) {
  const { t } = useTranslation();
  const locked = result === 'correct';
  const pool = useMemo(() => seededShuffle(activity.items, activity.id), [activity]);
  const byId = new Map(activity.items.map((item) => [item.id, item]));
  const placedIds = new Set(answer);
  const textSize = labelSize(activity.items, contentLanguage);

  const takeBack = (placedId: string) => onAnswerChange(answer.filter((id) => id !== placedId));

  return (
    <div className="flex flex-col gap-[clamp(1rem,6cqh,2.5rem)] sideways-phone:gap-2">
      <p className="text-center text-xl text-ink-soft max-md:sr-only short:sr-only">
        {t('activities.sequenceHelp')}
      </p>

      <ol className={rowClasses(activity.items.length)}>
        {activity.items.map((expected, index) => {
          const placedId = answer[index];
          const placed = placedId === undefined ? undefined : byId.get(placedId);
          if (placed === undefined || placedId === undefined) {
            return (
              <li
                key={`slot-${index}`}
                className={`${TILE_CLASSES} min-h-[clamp(5rem,28cqh,11rem)] sideways-phone:min-h-15 sideways-phone:flex-row border-dashed border-border bg-surface-muted text-2xl text-ink-soft`}
              >
                <span aria-hidden="true">{index + 1}</span>
                <span className="sr-only">
                  {t('activities.slot', { number: index + 1 })}: {t('activities.emptySlot')}
                </span>
              </li>
            );
          }
          const mark = placeMark(result, placedId === expected.id);
          const takeBackLabel = t('activities.takeBack', {
            item: itemName(placed, contentLanguage),
          });
          return (
            <li key={`slot-${index}`} className="flex min-w-0">
              <button
                type="button"
                disabled={locked}
                aria-label={
                  mark === 'retry' ? `${takeBackLabel}. ${t('lesson.tryAgain')}` : takeBackLabel
                }
                onClick={() => takeBack(placedId)}
                className={`${TILE_CLASSES} min-h-[clamp(5rem,28cqh,11rem)] sideways-phone:min-h-15 sideways-phone:flex-row w-full ${PLACE_MARK_CLASSES[mark]}`}
              >
                <ItemFace
                  item={placed}
                  language={contentLanguage}
                  assetUrl={assetUrl}
                  textSize={textSize}
                />
                <PlaceMarkBadge mark={mark} />
              </button>
            </li>
          );
        })}
      </ol>

      <div className={rowClasses(pool.length)}>
        {pool.map((item) => {
          const isUsed = placedIds.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              disabled={locked || isUsed}
              onClick={() => onAnswerChange([...answer, item.id])}
              className={`${TILE_CLASSES} min-h-[clamp(5rem,28cqh,11rem)] sideways-phone:min-h-15 sideways-phone:flex-row border-b-[7px] sideways-phone:border-b-4 border-border bg-card ${
                isUsed ? 'opacity-35' : ''
              }`}
            >
              <ItemFace
                item={item}
                language={contentLanguage}
                assetUrl={assetUrl}
                textSize={textSize}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
