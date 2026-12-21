import type { Choice } from '@dreamylearn/lesson-schema';
import { ChoiceTile, type ChoiceTileState } from '@dreamylearn/ui';

import type { Language } from '../../../shared/i18n/i18n';
import { itemName } from './item-name';
import { ItemPicture } from './ItemPicture';

export type ChoiceGridProps = {
  choices: Choice[];
  selectedId: string | null;
  result: 'none' | 'correct' | 'retry';
  onSelect: (choiceId: string) => void;
  language: Language;
  assetUrl: (file: string) => string;
  stateLabels: { correct: string; retry: string };
};

// One row on tablet and desktop, 2 × 2 on phone.
const COLUMNS = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' } as const;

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
  const columns = COLUMNS[choices.length as 2 | 3 | 4] ?? 'md:grid-cols-4';
  return (
    <div className={`grid grid-cols-2 gap-4 ${columns}`}>
      {choices.map((choice) => {
        const isSelected = choice.id === selectedId;
        const hasPicture = Boolean(choice.image || choice.symbol);
        return (
          <ChoiceTile
            key={choice.id}
            label={itemName(choice, language)}
            labelHidden={choice.hideLabel}
            icon={
              hasPicture ? <ItemPicture item={choice} assetUrl={assetUrl} size="lg" /> : undefined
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
