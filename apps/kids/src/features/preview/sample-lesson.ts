import type { CountObjectsActivity } from '@dreamylearn/lesson-schema';

import type { SceneMoment } from './use-preview-scene';

const FLOWERS = 4;

/** The question behind which the Studio shows a scene. */
export const SAMPLE_QUESTION: CountObjectsActivity = {
  id: 'sample',
  type: 'count-objects',
  prompt: { en: 'How many flowers?', vi: 'Có mấy bông hoa?' },
  feedback: {
    correct: { en: 'Yes, four flowers!', vi: 'Đúng rồi, bốn bông hoa!' },
    retry: { en: 'Count once more.', vi: 'Bé đếm lại nhé.' },
  },
  object: { symbol: '🌸', label: { en: 'flower', vi: 'bông hoa' } },
  count: FLOWERS,
  choices: [3, FLOWERS, 5],
};

export const SAMPLE_ANSWERS: Record<SceneMoment, number | null> = {
  thinking: null,
  right: FLOWERS,
  wrong: 3,
};
