import type { CountObjectsActivity } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';
import { CountObjectsView } from './CountObjectsView';

export const countObjectsTemplate = registerTemplate<CountObjectsActivity, number | null>({
  type: 'count-objects',
  emptyAnswer: () => null,
  isComplete: (_activity, answer) => answer !== null,
  isCorrect: (activity, answer) => answer === activity.count,
  View: CountObjectsView,
});
