import {
  type ActivityAuthoring,
  labelsOf,
  newQuestion,
  placeholder,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { SortGroupsActivity } from './schema';

export const sortGroupsAuthoring: ActivityAuthoring<SortGroupsActivity> = {
  type: 'sort-groups',
  create: (id) => ({
    ...newQuestion(id),
    type: 'sort-groups',
    groups: [
      { id: 'g1', label: placeholder() },
      { id: 'g2', label: placeholder() },
    ],
    items: [
      { id: 'i1', label: placeholder(), group: 'g1' },
      { id: 'i2', label: placeholder(), group: 'g2' },
      { id: 'i3', label: placeholder(), group: 'g1' },
    ],
  }),
  texts: ({ groups, items }) => [
    ...labelsOf(groups, 'groups', 'group'),
    ...labelsOf(items, 'items', 'group-item'),
  ],
  // A group has only a name.
  items: ({ items }) => items,
  mapItems: (activity, map) => ({ ...activity, items: activity.items.map(map) }),
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 'g1',
    type: 'sort-groups',
    prompt: { en: 'Put each one in its group.', vi: 'Xếp vào đúng nhóm.' },
    groups: [
      { id: 'g1', label: { en: 'Animals', vi: 'Con vật' } },
      { id: 'g2', label: { en: 'Food', vi: 'Đồ ăn' } },
    ],
    items: [
      { id: 'i1', label: { en: 'cat', vi: 'mèo' }, symbol: '🐱', group: 'g1' },
      { id: 'i2', label: { en: 'bread', vi: 'bánh mì' }, symbol: '🍞', group: 'g2' },
      { id: 'i3', label: { en: 'egg', vi: 'trứng' }, symbol: '🥚', group: 'g2' },
      { id: 'i4', label: { en: 'bird', vi: 'chim' }, symbol: '🐦', group: 'g1' },
    ],
    feedback: SAMPLE_FEEDBACK,
  },
};
