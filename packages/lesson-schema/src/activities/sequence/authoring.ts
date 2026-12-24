import {
  type ActivityAuthoring,
  labelsOf,
  newQuestion,
  placeholder,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { SequenceActivity } from './schema';

export const sequenceAuthoring: ActivityAuthoring<SequenceActivity> = {
  type: 'sequence',
  create: (id) => ({
    ...newQuestion(id),
    type: 'sequence',
    items: [
      { id: 'i1', label: placeholder() },
      { id: 'i2', label: placeholder() },
      { id: 'i3', label: placeholder() },
    ],
  }),
  texts: ({ items }) => labelsOf(items, 'items', 'sequence-item'),
  items: ({ items }) => items,
  mapItems: (activity, map) => ({ ...activity, items: activity.items.map(map) }),
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 's1',
    type: 'sequence',
    prompt: { en: 'Put the numbers in order', vi: 'Xếp các số theo thứ tự' },
    items: [
      { id: 'i1', label: '1' },
      { id: 'i2', label: '2' },
      { id: 'i3', label: '3' },
    ],
    feedback: SAMPLE_FEEDBACK,
  },
};
