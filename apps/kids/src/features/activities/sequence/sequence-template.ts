import type { SequenceActivity } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';
import { SequenceView } from './SequenceView';

export const sequenceTemplate = registerTemplate<SequenceActivity, string[]>({
  type: 'sequence',
  emptyAnswer: () => [],
  isComplete: (activity, answer) => answer.length === activity.items.length,
  isCorrect: (activity, answer) =>
    answer.length === activity.items.length &&
    activity.items.every((item, index) => answer[index] === item.id),
  View: SequenceView,
});
