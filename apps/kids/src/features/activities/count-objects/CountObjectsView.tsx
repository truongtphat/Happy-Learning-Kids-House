import type { CountObjectsActivity } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ChoiceGrid } from '../shared/ChoiceGrid';
import { itemName } from '../shared/item-name';
import { ItemPicture } from '../shared/ItemPicture';

type CountObjectsViewProps = ActivityViewProps<CountObjectsActivity, number | null>;

export function CountObjectsView({
  activity,
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: CountObjectsViewProps) {
  const { t } = useTranslation();
  const name = itemName(activity.object, contentLanguage);
  const hasPicture = Boolean(activity.object.image || activity.object.symbol);
  const choices = activity.choices.map((value) => ({ id: String(value), label: String(value) }));

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-wrap justify-center gap-4 rounded-[var(--radius-card)] bg-surface-muted p-6">
        {Array.from({ length: activity.count }, (_, index) => (
          <li key={index} className="flex min-h-16 min-w-16 items-center justify-center">
            <ItemPicture item={activity.object} assetUrl={assetUrl} size="lg" />
            {hasPicture ? (
              <span className="sr-only">{name}</span>
            ) : (
              <span className="font-heading text-2xl">{name}</span>
            )}
          </li>
        ))}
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
