import type { Choice } from '@dreamylearn/lesson-schema';
import { ChoiceTile, type ChoiceTileState } from '@dreamylearn/ui';

import type { Language } from '../../../shared/i18n/i18n';
import { gridColumns } from './grid-columns';
import { itemName } from './item-name';
import { ItemPicture } from './ItemPicture';
import { hasLargeLabels } from './large-labels';

export type ChoiceGridProps = {
  choices: Choice[];
  selectedId: string | null;
  result: 'none' | 'correct' | 'retry';
  onSelect: (choiceId: string) => void;
  language: Language;
  assetUrl: (file: string) => string;
  stateLabels: { correct: string; retry: string };
};

function tileState(isSelected: boolean, result: ChoiceGridProps['result']): ChoiceTileState {
  if (!isSelected) return 'idle';
  if (result === 'correct') return 'correct';
  if (result === 'retry') return 'retry';
  return 'selected';
}

export function ChoiceGrid({
  choices,
  selectedId,
  result,
  onSelect,
  language,
  assetUrl,
  stateLabels,
}: ChoiceGridProps) {
  const large = hasLargeLabels(choices, language);
  const pictureSize = choices.length === 2 ? 'xl' : 'lg';
  return (
    <div className={`grid gap-3 md:gap-5 ${gridColumns(choices, language)}`}>
      {choices.map((choice) => {
        const isSelected = choice.id === selectedId;
        const hasPicture = Boolean(choice.image || choice.symbol);
        return (
          <ChoiceTile
            key={choice.id}
            fill
            large={large}
            label={itemName(choice, language)}
            labelHidden={choice.hideLabel}
            icon={
              hasPicture ? (
                <ItemPicture item={choice} assetUrl={assetUrl} size={pictureSize} />
              ) : undefined
            }
            state={tileState(isSelected, result)}
            stateLabel={result === 'correct' ? stateLabels.correct : stateLabels.retry}
            disabled={result === 'correct'}
            onSelect={() => onSelect(choice.id)}
          />
        );
      })}
    </div>
  );
}
