import type { TapChoiceActivity } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';
import { type ChoiceAnswer, TapChoiceView } from './TapChoiceView';

export const tapChoiceTemplate = registerTemplate<TapChoiceActivity, ChoiceAnswer>({
  type: 'tap-choice',
  emptyAnswer: () => null,
  isComplete: (_activity, answer) => answer !== null,
  isCorrect: (activity, answer) =>
    activity.choices.some((choice) => choice.id === answer && choice.correct === true),
  View: TapChoiceView,
});
