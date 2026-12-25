import { describe, expect, it } from 'vitest';

import { buildLessonPack, SAMPLE_ACTIVITIES } from './testing/build-lesson-pack';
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

  it('rejects a lesson of only own words, which could not earn a star', () => {
    const ownWords = {
      ...SAMPLE_ACTIVITIES['short-answer'],
      accepted: undefined,
      sample: { en: 'I like to swim.' },
    };
    const only = validateLessonPack(buildLessonPack({ activities: [ownWords] }));
    expect(only).toEqual({
      ok: false,
      errors: ['activities: must have a question with a right answer'],
    });
    const mixed = [ownWords, SAMPLE_ACTIVITIES['tap-choice']];
    expect(validateLessonPack(buildLessonPack({ activities: mixed })).ok).toBe(true);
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
    if (activity?.type !== 'listen-and-pick') throw new Error('fixture changed');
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

  it('accepts every activity type', () => {
    expect(
      validateLessonPack(buildLessonPack({ activities: Object.values(SAMPLE_ACTIVITIES) })).ok,
    ).toBe(true);
  });

  it('requires a caption on listen-and-pick', () => {
    const activity = SAMPLE_ACTIVITIES['listen-and-pick'];
    const result = validateLessonPack(
      buildLessonPack({ activities: [{ ...activity, targetCaption: undefined } as never] }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('targetCaption'))).toBe(true);
  });

  it('accepts a known pose for Nunu only', () => {
    const withPose = (thinkingPose: unknown) =>
      validateLessonPack({
        ...buildLessonPack(),
        activities: [{ ...SAMPLE_ACTIVITIES['tap-choice'], thinkingPose }],
      });
    const result = withPose('count');
    expect(result.ok && result.value.activities[0]?.thinkingPose).toBe('count');
    expect(withPose(undefined).ok).toBe(true);
    expect(withPose('sleep').ok).toBe(false);
  });

  it('accepts a hint', () => {
    const activity = { ...SAMPLE_ACTIVITIES['tap-choice'], hint: { en: 'Look at the shape' } };
    expect(validateLessonPack(buildLessonPack({ activities: [activity] })).ok).toBe(true);
  });

  it('accepts plain and translated item labels', () => {
    const activity = SAMPLE_ACTIVITIES['tap-choice'];
    const choices = [
      { id: 'c1', label: { en: 'cat', vi: 'con mèo' } },
      { id: 'c2', label: 'B', correct: true },
    ];
    expect(validateLessonPack(buildLessonPack({ activities: [{ ...activity, choices }] })).ok).toBe(
      true,
    );
  });

  it('rejects duplicate drag pair ids', () => {
    const activity = SAMPLE_ACTIVITIES['drag-match'];
    const [first, second] = activity.pairs;
    if (!first || !second) throw new Error('fixture changed');
    const pairs = [first, { ...second, id: first.id }];
    const result = validateLessonPack(buildLessonPack({ activities: [{ ...activity, pairs }] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('duplicate pair id'))).toBe(true);
  });

  it('rejects count choices without the count', () => {
    const activity = { ...SAMPLE_ACTIVITIES['count-objects'], choices: [1, 2] };
    const result = validateLessonPack(buildLessonPack({ activities: [activity] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('choices must include the count'))).toBe(
      true,
    );
  });

  it('rejects duplicate number choices', () => {
    const activity = { ...SAMPLE_ACTIVITIES['count-objects'], choices: [3, 3, 4] };
    const result = validateLessonPack(buildLessonPack({ activities: [activity] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('duplicate number choice'))).toBe(true);
  });

  it('rejects a sequence of two items', () => {
    const { sequence } = SAMPLE_ACTIVITIES;
    const activity = { ...sequence, items: sequence.items.slice(0, 2) };
    expect(validateLessonPack(buildLessonPack({ activities: [activity] })).ok).toBe(false);
  });

  it('rejects duplicate sequence item ids', () => {
    const activity = SAMPLE_ACTIVITIES.sequence;
    const [first, second, third] = activity.items;
    if (!first || !second || !third) throw new Error('fixture changed');
    const items = [first, { ...second, id: first.id }, third];
    const result = validateLessonPack(buildLessonPack({ activities: [{ ...activity, items }] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.includes('duplicate item id'))).toBe(true);
  });

  it('drops an unknown language inside a text or a sound, and accepts the rest', () => {
    const activity = {
      ...SAMPLE_ACTIVITIES['tap-choice'],
      prompt: { en: 'Which one?', vi: 'Con nào?', fr: 'Lequel ?' },
      promptAudio: { en: { emma: 'p.webm' }, fr: { chloe: 'q.webm' } },
    };
    const result = validateLessonPack(buildLessonPack({ activities: [activity] }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.activities[0]?.prompt).toEqual({ en: 'Which one?', vi: 'Con nào?' });
    expect(result.value.activities[0]?.promptAudio).toEqual({ en: { emma: 'p.webm' } });
  });
});
