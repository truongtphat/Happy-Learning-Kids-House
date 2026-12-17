import type { DragMatchActivity } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';
import { isMatchComplete, isMatchCorrect, type MatchAnswer } from './drag-match-answer';
import { DragMatchView } from './DragMatchView';

export const dragMatchTemplate = registerTemplate<DragMatchActivity, MatchAnswer>({
  type: 'drag-match',
  emptyAnswer: () => ({}),
  isComplete: (activity, answer) =>
    isMatchComplete(
      activity.pairs.map((pair) => pair.id),
      answer,
    ),
  isCorrect: (activity, answer) =>
    isMatchCorrect(
      activity.pairs.map((pair) => pair.id),
      answer,
    ),
  View: DragMatchView,
});
