import type { Choice, MultiChoiceActivity, MultiChoiceAnswer } from '@dreamylearn/lesson-schema';
import type { ChoiceTileState } from '@dreamylearn/ui';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ChoiceTiles } from '../shared/ChoiceTiles';

// Two columns on phones, so a long word such as "watermelon" fits.
const FOUR = 'grid-cols-2 @min-[54rem]:grid-cols-4 sideways-phone:grid-cols-4';
const UP_TO_SIX = 'grid-cols-2 @min-[33rem]:grid-cols-3';

export function MultiChoiceView({
  activity: { choices },
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<MultiChoiceActivity, MultiChoiceAnswer>) {
  const { t } = useTranslation();
  const isMany = choices.length > 4;
  const isChosen = ({ id }: Choice) => answer.includes(id);

  function stateOf(choice: Choice): ChoiceTileState {
    if (!isChosen(choice)) return 'idle';
    if (result === 'correct') return 'correct';
    // Right ones stay calm, so the child sees what to change.
    return result === 'retry' && choice.correct !== true ? 'retry' : 'selected';
  }

  return (
    <ChoiceTiles
      choices={choices}
      columns={choices.length === 4 ? FOUR : UP_TO_SIX}
      pictureSize={isMany ? 'xs' : 'md'}
      flat={isMany}
      locked={result === 'correct'}
      stateOf={stateOf}
      isTicked={isChosen}
      onSelect={(id) =>
        onAnswerChange(
          answer.includes(id) ? answer.filter((other) => other !== id) : [...answer, id],
        )
      }
      language={contentLanguage}
      assetUrl={assetUrl}
      stateLabels={{ correct: t('lesson.correct'), retry: t('lesson.tryAgain') }}
    />
  );
}
