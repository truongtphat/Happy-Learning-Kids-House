import type { ListenAndPickActivity } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';
import { ListenAndPickView } from './ListenAndPickView';

export const listenAndPickTemplate = registerTemplate<ListenAndPickActivity, string | null>({
  type: 'listen-and-pick',
  emptyAnswer: () => null,
  isComplete: (_activity, answer) => answer !== null,
  isCorrect: (activity, answer) =>
    activity.choices.some((choice) => choice.id === answer && choice.correct === true),
  View: ListenAndPickView,
});
