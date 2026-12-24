import {
  type ActivityAuthoring,
  labelsOf,
  newChoices,
  newQuestion,
  placeholder,
  SAMPLE_FEEDBACK,
  SPOKEN_PROMPT,
} from '../authoring-contract';
import type { ListenAndPickActivity } from './schema';

export const listenAndPickAuthoring: ActivityAuthoring<ListenAndPickActivity> = {
  type: 'listen-and-pick',
  create: (id) => ({
    ...newQuestion(id),
    type: 'listen-and-pick',
    targetAudio: {},
    targetCaption: placeholder(),
    choices: newChoices(),
  }),
  texts: ({ choices, targetCaption }) => [
    ...labelsOf(choices, 'choices', 'choice'),
    { field: 'targetCaption', name: 'target-caption', value: targetCaption },
  ],
  items: ({ choices }) => choices,
  mapItems: (activity, map) => ({ ...activity, choices: activity.choices.map(map) }),
  spoken: [SPOKEN_PROMPT, { slot: 'target', field: 'targetCaption' }],
  sample: {
    id: 'a1',
    type: 'listen-and-pick',
    prompt: { en: 'Listen and pick the cat', vi: 'Nghe và chọn con mèo' },
    targetAudio: { en: { 'voice-emma-gb': 'cat.webm' }, vi: { 'voice-vi-hoai': 'cat.webm' } },
    targetCaption: { en: 'cat', vi: 'con mèo' },
    choices: [
      { id: 'c1', label: 'Dog', image: 'dog.png', correct: false },
      { id: 'c2', label: 'Cat', image: 'cat.png', correct: true },
      { id: 'c3', label: 'Fish', image: 'fish.png', correct: false },
    ],
    feedback: SAMPLE_FEEDBACK,
  },
};
