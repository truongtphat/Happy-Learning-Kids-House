import type { DragMatchActivity } from '@dreamylearn/lesson-schema';
import { type PointerEvent, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { itemName } from '../shared/item-name';
import { ItemFace } from '../shared/ItemFace';
import { labelSize } from '../shared/label-size';
import { PLACE_MARK_CLASSES, placeMark, rowClasses, TILE_CLASSES } from '../shared/place-tile';
import { PlaceMarkBadge } from '../shared/PlaceMarkBadge';
import { seededShuffle } from '../shared/seeded-shuffle';
import {
  itemOnTarget,
  type MatchAnswer,
  placeItem,
  removeFromTarget,
  targetIdAtPoint,
} from './drag-match-answer';

const DRAG_THRESHOLD_PX = 8;

type DragState = {
  itemId: string;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
};

export function DragMatchView({
  activity,
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<DragMatchActivity, MatchAnswer>) {
  const { t } = useTranslation();
  const [heldId, setHeldId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const suppressClick = useRef(false);
  const locked = result === 'correct';
  const targets = useMemo(() => seededShuffle(activity.pairs, activity.id), [activity]);
  const pairById = useMemo(
    () => new Map(activity.pairs.map((pair) => [pair.id, pair])),
    [activity],
  );

  const itemTextSize = labelSize(
    activity.pairs.map((pair) => pair.item),
    contentLanguage,
  );
  const targetTextSize = labelSize(
    activity.pairs.map((pair) => pair.target),
    contentLanguage,
  );

  function handleItemClick(itemId: string) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setHeldId(heldId === itemId ? null : itemId);
  }

  function handleTargetClick(targetId: string) {
    if (heldId !== null) {
      onAnswerChange(placeItem(answer, heldId, targetId));
      setHeldId(null);
      return;
    }
    if (itemOnTarget(answer, targetId) !== undefined) {
      onAnswerChange(removeFromTarget(answer, targetId));
    }
  }

  function handleItemPointerDown(event: PointerEvent<HTMLButtonElement>, itemId: string) {
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ itemId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 });
  }

  function handleItemPointerMove(event: PointerEvent<HTMLButtonElement>, itemId: string) {
    if (!drag || drag.itemId !== itemId) return;
    setDrag({
      ...drag,
      dx: event.clientX - drag.startX,
      dy: event.clientY - drag.startY,
    });
  }

  function handleItemPointerUp(event: PointerEvent<HTMLButtonElement>, itemId: string) {
    if (!drag || drag.itemId !== itemId) return;
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (distance > DRAG_THRESHOLD_PX) {
      suppressClick.current = true;
      setHeldId(null);
      const targetId = targetIdAtPoint(event.clientX, event.clientY);
      if (targetId !== undefined && !locked) {
        onAnswerChange(placeItem(answer, itemId, targetId));
      }
    }
    setDrag(null);
  }

  return (
    <div className="flex flex-col gap-[clamp(0.75rem,4cqh,2rem)] sideways-phone:gap-2">
      <p className="text-center text-xl text-ink-soft max-md:sr-only short:sr-only">
        {t('activities.dragHelp')}
      </p>

      <div className={rowClasses(activity.pairs.length)}>
        {activity.pairs.map((pair) => {
          const isUsed = answer[pair.id] !== undefined;
          const isHeld = heldId === pair.id;
          const dragOffset = drag && drag.itemId === pair.id ? drag : null;
          return (
            <button
              key={pair.id}
              type="button"
              data-item-id={pair.id}
              aria-pressed={isHeld}
              disabled={locked || isUsed}
              className={`${TILE_CLASSES} min-h-20 touch-none border-b-[7px] sideways-phone:min-h-14 sideways-phone:flex-row sideways-phone:border-b-4 ${
                isHeld ? 'border-primary bg-primary-soft' : 'border-border bg-card'
              } ${isUsed ? 'opacity-35' : ''} ${dragOffset ? 'z-10 shadow-soft' : ''}`}
              style={
                dragOffset
                  ? { transform: `translate(${dragOffset.dx}px, ${dragOffset.dy}px)` }
                  : undefined
              }
              onClick={() => handleItemClick(pair.id)}
              onPointerDown={(event) => handleItemPointerDown(event, pair.id)}
              onPointerMove={(event) => handleItemPointerMove(event, pair.id)}
              onPointerUp={(event) => handleItemPointerUp(event, pair.id)}
              onPointerCancel={() => setDrag(null)}
            >
              <ItemFace
                item={pair.item}
                language={contentLanguage}
                assetUrl={assetUrl}
                textSize={itemTextSize}
              />
            </button>
          );
        })}
      </div>

      <div className={rowClasses(targets.length)}>
        {targets.map((pair) => {
          const placedItemId = itemOnTarget(answer, pair.id);
          const placedPair = placedItemId === undefined ? undefined : pairById.get(placedItemId);
          const targetName = itemName(pair.target, contentLanguage);
          const accessibleName = placedPair
            ? t('activities.placedOn', {
                item: itemName(placedPair.item, contentLanguage),
                target: targetName,
              })
            : targetName;
          const mark = placedPair ? placeMark(result, placedPair.id === pair.id) : 'none';
          return (
            <button
              key={pair.id}
              type="button"
              data-target-id={pair.id}
              aria-label={
                mark === 'retry' ? `${accessibleName}. ${t('lesson.tryAgain')}` : accessibleName
              }
              disabled={locked}
              className={`${TILE_CLASSES} justify-between gap-2 bg-surface-muted sideways-phone:flex-row sideways-phone:gap-1 ${
                heldId !== null ? 'border-primary' : 'border-transparent'
              }`}
              onClick={() => handleTargetClick(pair.id)}
            >
              <span className="flex flex-1 flex-col items-center justify-center">
                <ItemFace
                  item={pair.target}
                  language={contentLanguage}
                  assetUrl={assetUrl}
                  textSize={targetTextSize}
                />
              </span>
              <span
                className={`relative flex min-h-[clamp(4rem,20cqh,8.5rem)] w-full flex-col sideways-phone:min-h-14 sideways-phone:flex-[0_0_48%] sideways-phone:flex-row sideways-phone:gap-0.5 sideways-phone:px-0 items-center justify-center rounded-xl border-3 p-0.5 md:rounded-2xl ${
                  placedPair ? PLACE_MARK_CLASSES[mark] : 'border-dashed border-border bg-card'
                }`}
              >
                {placedPair ? (
                  <ItemFace
                    item={placedPair.item}
                    language={contentLanguage}
                    assetUrl={assetUrl}
                    size="sm"
                    textSize={itemTextSize}
                  />
                ) : null}
                <PlaceMarkBadge mark={mark} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
