import type { ActivityOf, ActivityType } from '../activities';
import { ACTIVITY_AUTHORING } from '../authoring';
import type { LessonPack } from '../lesson-pack';

export const SAMPLE_ACTIVITIES = Object.fromEntries(
  Object.entries(ACTIVITY_AUTHORING).map(([type, { sample }]) => [type, sample]),
) as unknown as { [T in ActivityType]: ActivityOf<T> };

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
