import {
  type ActivityAuthoring,
  labelsOf,
  newChoices,
  newQuestion,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { TapChoiceActivity } from './schema';

export const tapChoiceAuthoring: ActivityAuthoring<TapChoiceActivity> = {
  type: 'tap-choice',
  create: (id) => ({ ...newQuestion(id), type: 'tap-choice', choices: newChoices() }),
  texts: ({ choices }) => labelsOf(choices, 'choices', 'choice'),
  items: ({ choices }) => choices,
  mapItems: (activity, map) => ({ ...activity, choices: activity.choices.map(map) }),
  spoken: [SPOKEN_PROMPT],
  sample: {
    id: 't1',
    type: 'tap-choice',
    prompt: { en: 'Which one is B?', vi: 'Đâu là chữ B?' },
    choices: [
      { id: 'c1', label: 'A' },
      { id: 'c2', label: 'B', correct: true },
      { id: 'c3', label: 'C' },
    ],
    feedback: SAMPLE_FEEDBACK,
  },
};
