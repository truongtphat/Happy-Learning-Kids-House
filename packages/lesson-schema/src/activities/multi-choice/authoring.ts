import {
  type ActivityAuthoring,
  labelsOf,
  newQuestion,
  placeholder,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { MultiChoiceActivity } from './schema';

export const multiChoiceAuthoring: ActivityAuthoring<MultiChoiceActivity> = {
  type: 'multi-choice',
  create: (id) => ({
    ...newQuestion(id),
    type: 'multi-choice',
    choices: [
      { id: 'c1', label: placeholder(), correct: true },
      { id: 'c2', label: placeholder(), correct: true },
      { id: 'c3', label: placeholder(), correct: false },
    ],
  }),
  texts: ({ choices }) => labelsOf(choices, 'choices', 'choice'),
  items: ({ choices }) => choices,
  mapItems: (activity, map) => ({ ...activity, choices: activity.choices.map(map) }),
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 'm1',
    type: 'multi-choice',
    prompt: { en: 'Tap all the fruits.', vi: 'Chạm vào tất cả trái cây.' },
    choices: [
      { id: 'c1', label: { en: 'apple', vi: 'quả táo' }, symbol: '🍎', correct: true },
      { id: 'c2', label: { en: 'bread', vi: 'bánh mì' }, symbol: '🍞' },
      { id: 'c3', label: { en: 'banana', vi: 'quả chuối' }, symbol: '🍌', correct: true },
      { id: 'c4', label: { en: 'egg', vi: 'quả trứng' }, symbol: '🥚' },
      { id: 'c5', label: { en: 'watermelon', vi: 'quả dưa hấu' }, symbol: '🍉', correct: true },
    ],
    feedback: SAMPLE_FEEDBACK,
  },
};
