import type { Language } from '@dreamylearn/language';
import type { Choice } from '@dreamylearn/lesson-schema';
import { ChoiceTile, type ChoiceTileState } from '@dreamylearn/ui';

import { itemName } from './item-name';
import { ItemPicture, type ItemPictureSize } from './ItemPicture';
import { labelSize } from './label-size';

export type ChoiceTilesProps = {
  choices: Choice[];
  onSelect: (choiceId: string) => void;
  language: Language;
  assetUrl: (file: string) => string;
  stateLabels: { correct: string; retry: string };
  /** Classes for the columns. */
  columns: string;
  pictureSize: ItemPictureSize;
  locked: boolean;
  stateOf: (choice: Choice) => ChoiceTileState;
  /** Given when several tiles can be chosen. */
  isTicked?: (choice: Choice) => boolean;
  flat?: boolean;
};

export function ChoiceTiles({
  choices,
  onSelect,
  language,
  assetUrl,
  stateLabels,
  columns,
  pictureSize,
  locked,
  stateOf,
  isTicked,
  flat,
}: ChoiceTilesProps) {
  const textSize = labelSize(choices, language);
  return (
    <div className={`grid gap-3 md:gap-5 ${flat ? 'sideways-phone:gap-2' : ''} ${columns}`}>
      {choices.map((choice) => (
        <ChoiceTile
          key={choice.id}
          fill
          textSize={textSize}
          label={itemName(choice, language)}
          labelHidden={choice.hideLabel}
          icon={
            choice.image || choice.symbol ? (
              <ItemPicture item={choice} assetUrl={assetUrl} size={pictureSize} />
            ) : undefined
          }
          state={stateOf(choice)}
          flat={flat}
          ticked={isTicked?.(choice)}
          stateLabel={locked ? stateLabels.correct : stateLabels.retry}
          disabled={locked}
          onSelect={() => onSelect(choice.id)}
        />
      ))}
    </div>
  );
}
