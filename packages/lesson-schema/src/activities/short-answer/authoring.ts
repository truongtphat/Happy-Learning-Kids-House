import type { Item } from '../../item';
import {
  type ActivityAuthoring,
  newQuestion,
  PLACEHOLDER,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { ShortAnswerActivity } from './schema';

/** The picture under the question, named after it. */
function pictureOf({ prompt, image }: ShortAnswerActivity): Item {
  return { label: prompt, image };
}

export const shortAnswerAuthoring: ActivityAuthoring<ShortAnswerActivity> = {
  type: 'short-answer',
  create: (id) => ({
    ...newQuestion(id),
    type: 'short-answer',
    accepted: { en: [PLACEHOLDER] },
  }),
  texts: ({ accepted, sample }) => [
    ...(accepted
      ? [{ field: 'accepted', name: 'accepted-answers' as const, value: accepted }]
      : []),
    ...(sample ? [{ field: 'sample', name: 'sample-answer' as const, value: sample }] : []),
  ],
  items: (activity) => (activity.image ? [pictureOf(activity)] : []),
  mapItems: (activity, map) =>
    activity.image ? { ...activity, image: map(pictureOf(activity)).image } : activity,
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 'w1',
    type: 'short-answer',
    prompt: { en: 'What animal is this?', vi: 'Đây là con gì?' },
    image: 'goat.webp',
    accepted: { en: ['goat', 'a goat'], vi: ['dê', 'con dê'] },
    feedback: SAMPLE_FEEDBACK,
  },
};
