import type { Activity, ActivityType, LessonPack } from '../lesson-pack';

const FEEDBACK = {
  correct: { en: 'Great job!', vi: 'Giỏi lắm!' },
  retry: { en: 'Try again', vi: 'Thử lại nhé' },
};

const LISTEN_AND_PICK_SAMPLE = {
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
  feedback: FEEDBACK,
} satisfies Extract<Activity, { type: 'listen-and-pick' }>;

export const SAMPLE_ACTIVITIES = {
  'listen-and-pick': LISTEN_AND_PICK_SAMPLE,
  'tap-choice': {
    id: 't1',
    type: 'tap-choice',
    prompt: { en: 'Which one is B?', vi: 'Đâu là chữ B?' },
    choices: [
      { id: 'c1', label: 'A' },
      { id: 'c2', label: 'B', correct: true },
      { id: 'c3', label: 'C' },
    ],
    feedback: FEEDBACK,
  },
  'drag-match': {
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
    feedback: FEEDBACK,
  },
  'count-objects': {
    id: 'n1',
    type: 'count-objects',
    prompt: { en: 'How many apples?', vi: 'Có mấy quả táo?' },
    object: { label: { en: 'apple', vi: 'quả táo' }, symbol: '🍎' },
    count: 3,
    choices: [2, 3, 4],
    feedback: FEEDBACK,
  },
  sequence: {
    id: 's1',
    type: 'sequence',
    prompt: { en: 'Put the numbers in order', vi: 'Xếp các số theo thứ tự' },
    items: [
      { id: 'i1', label: '1' },
      { id: 'i2', label: '2' },
      { id: 'i3', label: '3' },
    ],
    feedback: FEEDBACK,
  },
} satisfies { [K in ActivityType]: Extract<Activity, { type: K }> };

export function buildLessonPack(overrides: Partial<LessonPack> = {}): LessonPack {
  const pack: LessonPack = {
    schemaVersion: 1,
    lessonId: 'lang-alpha-01',
    island: 'language',
    level: 1,
    objective: { en: 'Recognise the sound of a cat', vi: 'Nhận biết âm thanh con mèo' },
    estimatedMinutes: 5,
    curriculum: [{ framework: 'cambridge-yle', level: 'Starters', code: 'L1.1' }],
    activities: [SAMPLE_ACTIVITIES['listen-and-pick']],
    rewards: { stars: 3, xp: 10 },
    ...overrides,
  };
  return pack;
}

export { buildCatalog, buildManifest } from './build-catalog';
