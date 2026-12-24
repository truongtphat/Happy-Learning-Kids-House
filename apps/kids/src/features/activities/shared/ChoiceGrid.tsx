import type { Language } from '@dreamylearn/language';
import type { Choice } from '@dreamylearn/lesson-schema';
import type { ChoiceTileState } from '@dreamylearn/ui';

import { ChoiceTiles } from './ChoiceTiles';
import { gridColumns } from './grid-columns';

export type ChoiceGridProps = {
  choices: Choice[];
  selectedId: string | null;
  result: 'none' | 'correct' | 'retry';
  onSelect: (choiceId: string) => void;
  language: Language;
  assetUrl: (file: string) => string;
  stateLabels: { correct: string; retry: string };
};

const STATE_AFTER_CHECK: Record<ChoiceGridProps['result'], ChoiceTileState> = {
  none: 'selected',
  correct: 'correct',
  retry: 'retry',
};

/** One of the tiles is the answer. */
export function ChoiceGrid({ selectedId, result, ...tiles }: ChoiceGridProps) {
  const state = STATE_AFTER_CHECK[result];
  return (
    <ChoiceTiles
      {...tiles}
      columns={gridColumns(tiles.choices, tiles.language)}
      pictureSize={tiles.choices.length === 2 ? 'xl' : 'lg'}
      locked={result === 'correct'}
      stateOf={({ id }) => (id === selectedId ? state : 'idle')}
    />
  );
}
