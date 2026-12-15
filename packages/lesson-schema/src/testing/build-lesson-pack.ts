import type { LessonPack } from '../lesson-pack';

export function buildLessonPack(overrides: Partial<LessonPack> = {}): LessonPack {
  const pack: LessonPack = {
    schemaVersion: 1,
    lessonId: 'lang-alpha-01',
    island: 'language',
    level: 1,
    objective: { en: 'Recognise the sound of a cat', vi: 'Nhận biết âm thanh con mèo' },
    estimatedMinutes: 5,
    curriculum: [{ framework: 'cambridge-yle', level: 'Starters', code: 'L1.1' }],
    activities: [
      {
        id: 'a1',
        type: 'listen-and-pick',
        prompt: { en: 'Listen and pick the cat', vi: 'Nghe và chọn con mèo' },
        targetAudio: { en: { 'voice-emma-gb': 'cat.webm' }, vi: { 'voice-vi-hoai': 'cat.webm' } },
        choices: [
          { id: 'c1', label: 'Dog', image: 'dog.png', correct: false },
          { id: 'c2', label: 'Cat', image: 'cat.png', correct: true },
          { id: 'c3', label: 'Fish', image: 'fish.png', correct: false },
        ],
        feedback: {
          correct: { en: 'Great job!', vi: 'Giỏi lắm!' },
          retry: { en: 'Try again', vi: 'Thử lại nhé' },
        },
      },
    ],
    rewards: { stars: 3, xp: 10 },
    ...overrides,
  };
  return pack;
}
