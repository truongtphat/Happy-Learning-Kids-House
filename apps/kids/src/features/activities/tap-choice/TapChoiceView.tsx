import type { TapChoiceActivity } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ChoiceGrid } from '../shared/ChoiceGrid';

export type ChoiceAnswer = string | null;

export function TapChoiceView({
  activity,
  answer,
  onAnswerChange,
  result,
  contentLanguage,
  assetUrl,
}: ActivityViewProps<TapChoiceActivity, ChoiceAnswer>) {
  const { t } = useTranslation();
  return (
    <ChoiceGrid
      choices={activity.choices}
      selectedId={answer}
      result={result}
      onSelect={onAnswerChange}
      language={contentLanguage}
      assetUrl={assetUrl}
      stateLabels={{ correct: t('lesson.correct'), retry: t('lesson.tryAgain') }}
    />
  );
}
