import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { createActivity } from './activity-defaults';
import type { LessonDraft } from './draft-ops';
import { collectChecks } from './lesson-checks';

const tap = SAMPLE_ACTIVITIES['tap-choice'];
const count = SAMPLE_ACTIVITIES['count-objects'];

function summary(draft: LessonDraft) {
  return collectChecks(draft).map(({ path, text }) =>
    'schemaText' in text ? text.schemaText : `${path} ${text.key}`,
  );
}

describe('collectChecks', () => {
  it('finds nothing in a complete lesson of every activity type', () => {
    const activities = Object.values(SAMPLE_ACTIVITIES);
    expect(collectChecks(buildLessonPack({ activities }))).toEqual([]);
  });

  it.each([
    [],
    [{ framework: 'cambridge-yle' as const, code: '' }],
    [
      { framework: 'cambridge-yle' as const, code: '' },
      { framework: 'cambridge-yle' as const, code: '' },
    ],
  ])('asks for a learning goal once', (...curriculum) => {
    expect(summary(buildLessonPack({ curriculum }))).toEqual([
      'curriculum editor.checks.goalMissing',
    ]);
  });

  it('asks for a first question in our words only', () => {
    expect(summary(buildLessonPack({ activities: [] }))).toEqual([
      'activities editor.checks.needsRight',
    ]);
  });

  it('names a missing text once, although the schema reports it too', () => {
    const draft = buildLessonPack({
      objective: { en: '', vi: 'Đếm' },
      activities: [{ ...tap, prompt: { en: 'Which one?' } }],
    });
    expect(summary(draft)).toEqual([
      'objective.en editor.checks.enMissing',
      'activities.0.prompt.vi editor.checks.viMissing',
    ]);
  });

  it('tells which field and number, and where to find it', () => {
    const choices = [
      { id: 'c1', label: 'A' },
      { id: 'c2', label: { en: 'B' }, correct: true },
    ];
    const [check] = collectChecks(buildLessonPack({ activities: [count, { ...tap, choices }] }));
    expect(check).toEqual({
      path: 'activities.1.choices.1.label.vi',
      activityIndex: 1,
      field: 'choices.1.label.vi',
      text: {
        key: 'editor.checks.viMissing',
        fieldKey: 'editor.choice.choiceNumber',
        values: { number: 2 },
      },
    });
  });

  it('has a sentence for the count and for the correct answer', () => {
    const draft = buildLessonPack({
      activities: [
        { ...count, count: 9 },
        { ...tap, choices: tap.choices.map((choice) => ({ ...choice, correct: false })) },
      ],
    });
    const checks = collectChecks(draft);
    expect(checks.map((check) => check.text)).toEqual([
      { key: 'editor.checks.missingCount', values: { count: 9 } },
      { key: 'editor.checks.oneCorrect' },
    ]);
  });

  it('keeps schema problems without a sentence of their own', () => {
    const draft = buildLessonPack({ activities: [tap, { ...tap }], estimatedMinutes: 99 });
    const texts = summary(draft);
    expect(texts).toHaveLength(2);
    expect(texts[0]).toMatch(/^estimatedMinutes: /);
    expect(texts[1]).toBe('activities.1.id: duplicate activity id');
  });

  it('asks for the texts of a new activity, and puts the lesson details first', () => {
    const draft = { ...buildLessonPack(), objective: undefined };
    draft.activities = [createActivity('sequence', 'a1')];
    const checks = collectChecks(draft);
    expect(checks.slice(0, 2).map((check) => check.path)).toEqual(['objective.en', 'objective.vi']);
    expect(checks.map((check) => check.path)).toContain('activities.0.items.2.label.en');
  });

  it('lists English before Vietnamese, and a plain label once', () => {
    const choices = [
      { id: 'c1', label: '' },
      { id: 'c2', label: { en: '', vi: '' }, correct: true },
    ];
    const activities = [{ ...tap, prompt: { en: '' }, choices }];
    expect(summary(buildLessonPack({ activities }))).toEqual([
      'activities.0.prompt.en editor.checks.enMissing',
      'activities.0.prompt.vi editor.checks.viMissing',
      'activities.0.choices.0.label.en editor.checks.enMissing',
      'activities.0.choices.1.label.en editor.checks.enMissing',
      'activities.0.choices.1.label.vi editor.checks.viMissing',
    ]);
  });

  it('survives content that is not a lesson', () => {
    expect(collectChecks({}).length).toBeGreaterThan(0);
    const broken = { activities: [{ id: 'a1', type: 'tap-choice' }] } as unknown as LessonDraft;
    expect(collectChecks(broken).length).toBeGreaterThan(0);
  });
});
