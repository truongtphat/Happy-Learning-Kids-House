import type { CountObjectsActivity } from '@dreamylearn/lesson-schema';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ChoiceGrid } from '../shared/ChoiceGrid';
import { itemName } from '../shared/item-name';
import { ItemPicture } from '../shared/ItemPicture';

type CountObjectsViewProps = ActivityViewProps<CountObjectsActivity, number | null>;

const FEW_OBJECTS = 5;

export function CountObjectsView({
  activity,
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: CountObjectsViewProps) {
  const { t } = useTranslation();
  // Tap order. Only a counting help: never checked, saved or sent.
  const [touched, setTouched] = useState<number[]>([]);
  const name = itemName(activity.object, contentLanguage);
  const hasPicture = Boolean(activity.object.image || activity.object.symbol);
  const choices = activity.choices.map((value) => ({ id: String(value), label: String(value) }));
  const isFew = activity.count <= FEW_OBJECTS;

  function toggle(index: number) {
    setTouched((current) =>
      current.includes(index) ? current.filter((other) => other !== index) : [...current, index],
    );
  }

  return (
    <div className="flex flex-col gap-[clamp(0.75rem,4cqh,1.75rem)] sideways-phone:grid sideways-phone:grid-cols-[minmax(0,1fr)_minmax(12.5rem,36%)] sideways-phone:items-center sideways-phone:gap-3">
      <ul className="flex flex-wrap justify-center gap-2 rounded-[28px] bg-surface-muted p-2 md:gap-4 md:p-5 sideways-phone:gap-1 sideways-phone:p-1">
        {Array.from({ length: activity.count }, (_, index) => {
          const number = touched.indexOf(index) + 1;
          return (
            <li key={index}>
              <button
                type="button"
                aria-label={number > 0 ? `${name} ${number}` : undefined}
                disabled={result === 'correct'}
                onClick={() => toggle(index)}
                className={`relative flex min-h-14 min-w-14 items-center justify-center rounded-2xl p-0.5 transition-transform motion-reduce:transition-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  number > 0 ? '-translate-y-1' : ''
                }`}
              >
                <ItemPicture
                  item={activity.object}
                  assetUrl={assetUrl}
                  size={isFew ? 'md' : 'sm'}
                />
                <span className={hasPicture ? 'sr-only' : 'font-heading text-2xl'}>{name}</span>
                {number > 0 ? (
                  <span
                    data-counted={number}
                    className="absolute -bottom-1 -right-1 grid h-8 min-w-8 place-items-center rounded-full border-3 border-primary bg-card font-heading text-xl leading-none"
                  >
                    {number}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      <ChoiceGrid
        choices={choices}
        selectedId={answer === null ? null : String(answer)}
        result={result}
        onSelect={(id) => onAnswerChange(Number(id))}
        language={contentLanguage}
        assetUrl={assetUrl}
        stateLabels={{ correct: t('lesson.correct'), retry: t('lesson.tryAgain') }}
      />
    </div>
  );
}
