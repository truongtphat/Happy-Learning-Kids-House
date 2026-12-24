import type { Item } from '../../item';
import {
  type ActivityAuthoring,
  newQuestion,
  placeholder,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { FillBlankActivity } from './schema';

/** The picture above the sentence, named after it. */
function pictureOf({ text, image }: FillBlankActivity): Item {
  return { label: text, image };
}

export const fillBlankAuthoring: ActivityAuthoring<FillBlankActivity> = {
  type: 'fill-blank',
  create: (id) => ({
    ...newQuestion(id),
    type: 'fill-blank',
    input: 'words',
    text: placeholder(),
    blanks: [{ id: 'b1', answer: placeholder() }],
    extra: [placeholder()],
  }),
  texts: ({ text, blanks, extra = [] }) => [
    { field: 'text', name: 'blank-text', value: text },
    ...blanks.map(({ answer }, index) => ({
      field: `blanks.${index}.answer`,
      name: 'blank-answer' as const,
      number: index + 1,
      value: answer,
    })),
    ...extra.map((label, index) => ({
      field: `extra.${index}`,
      name: 'extra-tile' as const,
      number: index + 1,
      value: label,
    })),
  ],
  items: (activity) => (activity.image ? [pictureOf(activity)] : []),
  mapItems: (activity, map) =>
    activity.image ? { ...activity, image: map(pictureOf(activity)).image } : activity,
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 'f1',
    type: 'fill-blank',
    prompt: { en: 'Put the words in the right place.', vi: 'Đặt từ vào đúng chỗ.' },
    input: 'words',
    image: 'bird.webp',
    text: { en: 'The {b1} can fly. The {b2} can swim.', vi: '{b1} biết bay. {b2} biết bơi.' },
    blanks: [
      { id: 'b1', answer: { en: 'bird', vi: 'Chim' } },
      { id: 'b2', answer: { en: 'fish', vi: 'Cá' } },
    ],
    extra: [{ en: 'lamp', vi: 'Đèn' }],
    feedback: SAMPLE_FEEDBACK,
  },
};
