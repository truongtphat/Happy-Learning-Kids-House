import { describe, expect, it } from 'vitest';

import { buildLessonPack } from './testing/build-lesson-pack';
import { validateLessonPack } from './validate';

describe('validateLessonPack', () => {
  it('accepts a valid lesson pack', () => {
    expect(validateLessonPack(buildLessonPack()).ok).toBe(true);
  });

  it('rejects missing English text', () => {
    const result = validateLessonPack(buildLessonPack({ objective: { vi: 'x' } as never }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('objective.en'))).toBe(true);
  });

  it('rejects an activity with no correct choice', () => {
    const base = buildLessonPack();
    const activity = base.activities[0];
    if (activity?.type !== 'listen-and-pick') throw new Error('fixture changed');
    const choices = activity.choices.map((choice) => ({ ...choice, correct: false }));
    const result = validateLessonPack(buildLessonPack({ activities: [{ ...activity, choices }] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('exactly one correct choice'))).toBe(true);
  });

  it('rejects an activity with two correct choices', () => {
    const base = buildLessonPack();
    const activity = base.activities[0];
    if (activity?.type !== 'listen-and-pick') throw new Error('fixture changed');
    const choices = activity.choices.map((choice) => ({ ...choice, correct: true }));
    const result = validateLessonPack(buildLessonPack({ activities: [{ ...activity, choices }] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('exactly one correct choice'))).toBe(true);
  });

  it('rejects duplicate activity ids', () => {
    const base = buildLessonPack();
    const activity = base.activities[0];
    if (!activity) throw new Error('fixture changed');
    const result = validateLessonPack(buildLessonPack({ activities: [activity, activity] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('duplicate activity id'))).toBe(true);
  });

  it('rejects duplicate choice ids', () => {
    const base = buildLessonPack();
    const activity = base.activities[0];
    if (!activity) throw new Error('fixture changed');
    const [first, second] = activity.choices;
    if (!first || !second) throw new Error('fixture changed');
    const duplicated = { ...activity, choices: [first, { ...second, id: first.id }] };
    const result = validateLessonPack(buildLessonPack({ activities: [duplicated] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('duplicate choice id'))).toBe(true);
  });

  it('rejects an unknown activity type', () => {
    const base = buildLessonPack();
    const activity = base.activities[0];
    if (!activity) throw new Error('fixture changed');
    const result = validateLessonPack(
      buildLessonPack({ activities: [{ ...activity, type: 'dance' } as never] }),
    );
    expect(result.ok).toBe(false);
  });

  it('accepts Vietnamese as optional', () => {
    expect(validateLessonPack(buildLessonPack({ objective: { en: 'Hi' } })).ok).toBe(true);
  });
});
