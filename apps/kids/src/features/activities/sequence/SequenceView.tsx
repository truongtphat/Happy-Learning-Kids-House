import type { SequenceActivity } from '@dreamylearn/lesson-schema';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { itemName } from '../shared/item-name';
import { ItemPicture } from '../shared/ItemPicture';
import { seededShuffle } from '../shared/seeded-shuffle';

const SLOT_CLASSES =
  'flex min-h-24 min-w-24 flex-col items-center justify-center gap-1 rounded-[var(--radius-card)] border-4 border-primary bg-card p-3 font-heading text-3xl text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed';

const POOL_CLASSES =
  'flex min-h-24 min-w-24 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-4 border-border bg-card p-4 font-heading text-3xl text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed';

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

  const takeBack = (placedId: string) => onAnswerChange(answer.filter((id) => id !== placedId));

  return (
    <div className="flex flex-col gap-6">
      <p className="text-center text-xl text-ink-soft">{t('activities.sequenceHelp')}</p>

      <ol className="flex flex-wrap justify-center gap-3">
        {activity.items.map((_, index) => {
          const placedId = answer[index];
          const placed = placedId === undefined ? undefined : byId.get(placedId);
          if (placed === undefined || placedId === undefined) {
            return (
              <li
                key={`slot-${index}`}
                className="flex min-h-24 min-w-24 items-center justify-center rounded-[var(--radius-card)] border-4 border-dashed border-border bg-surface-muted font-heading text-xl text-ink-soft"
              >
                <span aria-hidden="true">{index + 1}</span>
                <span className="sr-only">
                  {t('activities.slot', { number: index + 1 })}: {t('activities.emptySlot')}
                </span>
              </li>
            );
          }
          const name = itemName(placed, contentLanguage);
          return (
            <li key={`slot-${index}`}>
              <button
                type="button"
                disabled={locked}
                aria-label={t('activities.takeBack', { item: name })}
                onClick={() => takeBack(placedId)}
                className={SLOT_CLASSES}
              >
                <ItemPicture item={placed} assetUrl={assetUrl} />
                <span>{name}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap justify-center gap-4">
        {pool
          .filter((item) => !placedIds.has(item.id))
          .map((item) => {
            const name = itemName(item, contentLanguage);
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => onAnswerChange([...answer, item.id])}
                className={POOL_CLASSES}
              >
                <ItemPicture item={item} assetUrl={assetUrl} size="lg" />
                <span className={item.hideLabel ? 'sr-only' : undefined}>{name}</span>
              </button>
            );
          })}
      </div>
    </div>
  );
}
