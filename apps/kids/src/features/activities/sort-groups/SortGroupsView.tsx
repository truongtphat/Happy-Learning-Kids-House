import type {
  SortGroup,
  SortGroupsActivity,
  SortGroupsAnswer,
  SortItem,
} from '@dreamylearn/lesson-schema';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { itemName } from '../shared/item-name';
import { ItemFace } from '../shared/ItemFace';
import { labelSize } from '../shared/label-size';
import { PLACE_MARK_CLASSES, type PlaceMark, placeMark, TILE_CLASSES } from '../shared/place-tile';
import { PlaceMarkBadge } from '../shared/PlaceMarkBadge';
import { useDrag } from '../shared/use-drag';

const GROUP_COLUMNS: Record<number, string> = {
  2: 'grid-cols-2',
  // Below each other on phones.
  3: 'grid-cols-1 @max-[33rem]:gap-1 @min-[33rem]:grid-cols-3',
};

// The word under its picture makes narrow tiles: fewer rows where height is scarce.
const WORD_BELOW_SIDEWAYS =
  'sideways-phone:flex-col sideways-phone:gap-0 sideways-phone:border-b-4 sideways-phone:px-1.5 sideways-phone:py-0';
const WORD_BELOW_ON_PHONES = '@max-[33rem]:flex-col @max-[33rem]:gap-0 @max-[33rem]:py-0';

export function SortGroupsView({
  activity: { groups, items },
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<SortGroupsActivity, SortGroupsAnswer>) {
  const { t } = useTranslation();
  const hasThreeGroups = groups.length === 3;
  const locked = result === 'correct';
  const { heldId, isDragged, itemProps, placeHeld } = useDrag({
    locked,
    onPlace: (itemId, groupId) => onAnswerChange({ ...answer, [itemId]: groupId }),
  });
  const textSize = labelSize(items, contentLanguage) === 'normal' ? 'normal' : 'medium';
  const waiting = items.filter(({ id }) => answer[id] === undefined);

  // A tap anywhere in the box puts the held item there, also on another item, which is easily hit.
  function handleGroupClick(event: MouseEvent, groupId: string) {
    if (!(event.target as Element).closest('[data-item-id]')) placeHeld(groupId);
  }

  function renderItem(item: SortItem, group?: SortGroup) {
    const isHeld = heldId === item.id;
    const drag = itemProps(item.id);
    const groupName = group && itemName({ label: group.label }, contentLanguage);
    const mark: PlaceMark = groupName ? placeMark(result, answer[item.id] === item.group) : 'none';
    const name = itemName(item, contentLanguage);
    const place = groupName ? t('activities.inGroup', { item: name, group: groupName }) : name;
    return (
      <button
        key={item.id}
        type="button"
        {...drag}
        onClick={() => {
          if (isHeld || !group || !placeHeld(group.id)) drag.onClick();
        }}
        aria-label={mark === 'retry' ? `${place}. ${t('lesson.tryAgain')}` : place}
        disabled={locked}
        className={`${TILE_CLASSES} min-h-14 min-w-14 touch-none flex-row gap-1.5 border-b-[6px] px-2.5 ${WORD_BELOW_SIDEWAYS} ${
          hasThreeGroups ? WORD_BELOW_ON_PHONES : ''
        } ${
          isHeld ? 'border-primary bg-primary-soft' : itemColors(mark)
        } ${isDragged(item.id) ? 'z-10 shadow-soft' : ''}`}
      >
        <ItemFace
          item={item}
          language={contentLanguage}
          assetUrl={assetUrl}
          size="xxs"
          textSize={textSize}
        />
        <PlaceMarkBadge mark={mark} small />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-[clamp(0.5rem,3cqh,1.5rem)]">
      <p className="text-center text-xl text-ink-soft max-md:sr-only short:sr-only">
        {t('activities.dragHelp')}
      </p>
      {waiting.length > 0 ? (
        <div className="flex flex-wrap justify-center gap-2 md:gap-3 sideways-phone:gap-1.5">
          {waiting.map((item) => renderItem(item))}
        </div>
      ) : null}
      <div className={`grid gap-2 md:gap-4 ${GROUP_COLUMNS[groups.length]}`}>
        {groups.map((group) => {
          const name = itemName({ label: group.label }, contentLanguage);
          const inside = items.filter(({ id }) => answer[id] === group.id);
          return (
            <div
              key={group.id}
              data-target-id={group.id}
              onClick={(event) => handleGroupClick(event, group.id)}
              className={`relative flex min-h-[clamp(5.5rem,34cqh,14rem)] flex-col items-center gap-1.5 rounded-3xl border-3 border-dashed p-1.5 md:p-3 sideways-phone:gap-0.5 sideways-phone:p-0.5 ${
                hasThreeGroups ? '@max-[33rem]:min-h-14 @max-[33rem]:gap-0.5 @max-[33rem]:p-1' : ''
              } ${heldId === null ? 'border-border' : 'border-primary'} bg-surface-muted`}
            >
              {/* Covers the whole box, so it is an easy target; the items lie above it. */}
              <button
                type="button"
                aria-label={name}
                disabled={locked}
                className="absolute -inset-[3px] rounded-3xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none relative text-center font-heading text-xl leading-tight md:text-2xl sideways-phone:text-xl sideways-phone:leading-none"
              >
                {name}
              </span>
              {inside.length > 0 ? (
                <div className="flex flex-wrap justify-center gap-1.5 md:gap-2 sideways-phone:gap-1">
                  {inside.map((item) => renderItem(item, group))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function itemColors(mark: PlaceMark): string {
  return mark === 'none' ? 'border-border bg-card' : PLACE_MARK_CLASSES[mark];
}
