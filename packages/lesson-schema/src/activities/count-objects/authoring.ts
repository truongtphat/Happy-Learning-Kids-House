import {
  type ActivityAuthoring,
  newQuestion,
  placeholder,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { CountObjectsActivity } from './schema';

export const countObjectsAuthoring: ActivityAuthoring<CountObjectsActivity> = {
  type: 'count-objects',
  create: (id) => ({
    ...newQuestion(id),
    type: 'count-objects',
    object: { label: placeholder() },
    count: 1,
    choices: [1, 2],
  }),
  texts: ({ object }) => [{ field: 'object.label', name: 'counted-object', value: object.label }],
  items: ({ object }) => [object],
  mapItems: (activity, map) => ({ ...activity, object: map(activity.object) }),
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 'n1',
    type: 'count-objects',
    prompt: { en: 'How many apples?', vi: 'Có mấy quả táo?' },
    object: { label: { en: 'apple', vi: 'quả táo' }, symbol: '🍎' },
    count: 3,
    choices: [2, 3, 4],
    feedback: SAMPLE_FEEDBACK,
  },
};
