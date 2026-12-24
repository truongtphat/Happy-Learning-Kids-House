import {
  type ActivityAuthoring,
  newQuestion,
  placeholder,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { DragMatchActivity } from './schema';

export const dragMatchAuthoring: ActivityAuthoring<DragMatchActivity> = {
  type: 'drag-match',
  create: (id) => ({
    ...newQuestion(id),
    type: 'drag-match',
    pairs: [
      { id: 'p1', item: { label: placeholder() }, target: { label: placeholder() } },
      { id: 'p2', item: { label: placeholder() }, target: { label: placeholder() } },
    ],
  }),
  texts: ({ pairs }) =>
    pairs.flatMap(({ item, target }, index) => [
      {
        field: `pairs.${index}.item.label`,
        name: 'pair-item',
        number: index + 1,
        value: item.label,
      },
      {
        field: `pairs.${index}.target.label`,
        name: 'pair-target',
        number: index + 1,
        value: target.label,
      },
    ]),
  items: ({ pairs }) => pairs.flatMap(({ item, target }) => [item, target]),
  mapItems: (activity, map) => ({
    ...activity,
    pairs: activity.pairs.map((pair) => ({
      ...pair,
      item: map(pair.item),
      target: map(pair.target),
    })),
  }),
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 'd1',
    type: 'drag-match',
    prompt: { en: 'Match the word to the picture', vi: 'Nối từ với hình' },
    pairs: [
      {
        id: 'p1',
        item: { label: 'cat' },
        target: { label: { en: 'cat', vi: 'con mèo' }, symbol: '🐱', hideLabel: true },
      },
      {
        id: 'p2',
        item: { label: 'dog' },
        target: { label: { en: 'dog', vi: 'con chó' }, symbol: '🐶', hideLabel: true },
      },
    ],
    feedback: SAMPLE_FEEDBACK,
  },
};
