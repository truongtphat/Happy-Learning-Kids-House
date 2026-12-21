import type { DragMatchActivity } from '@dreamylearn/lesson-schema';
import { type PointerEvent, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { itemName } from '../shared/item-name';
import { ItemPicture } from '../shared/ItemPicture';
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

const POOL_ITEM_BASE =
  'flex min-h-24 min-w-24 touch-none flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-4 bg-card p-4 font-heading text-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary';

const TARGET_BASE =
  'flex min-h-32 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-4 bg-surface-muted p-4 font-heading text-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary';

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
  const pool = activity.pairs.filter((pair) => answer[pair.id] === undefined);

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
    <div className="flex flex-col gap-6">
      <p className="text-center text-xl text-ink-soft">{t('activities.dragHelp')}</p>

      <div className="flex flex-wrap justify-center gap-4">
        {pool.map((pair) => {
          const isHeld = heldId === pair.id;
          const dragOffset = drag && drag.itemId === pair.id ? drag : null;
          const stateClass = isHeld ? 'border-primary bg-primary-soft' : 'border-border';
          const draggingClass = dragOffset ? 'relative z-10 shadow-soft' : '';
          return (
            <button
              key={pair.id}
              type="button"
              data-item-id={pair.id}
              aria-pressed={isHeld}
              disabled={locked}
              className={`${POOL_ITEM_BASE} ${stateClass} ${draggingClass}`}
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
              <ItemPicture item={pair.item} assetUrl={assetUrl} />
              <span className={pair.item.hideLabel ? 'sr-only' : undefined}>
                {itemName(pair.item, contentLanguage)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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
          const borderClass = heldId !== null ? 'border-primary' : 'border-dashed border-border';
          return (
            <button
              key={pair.id}
              type="button"
              data-target-id={pair.id}
              aria-label={accessibleName}
              disabled={locked}
              className={`${TARGET_BASE} ${borderClass}`}
              onClick={() => handleTargetClick(pair.id)}
            >
              <ItemPicture item={pair.target} assetUrl={assetUrl} size="lg" />
              <span className={pair.target.hideLabel ? 'sr-only' : undefined}>{targetName}</span>
              {placedPair && (
                <span className="flex items-center gap-2 rounded bg-card p-2">
                  <ItemPicture item={placedPair.item} assetUrl={assetUrl} />
                  <span>{itemName(placedPair.item, contentLanguage)}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
