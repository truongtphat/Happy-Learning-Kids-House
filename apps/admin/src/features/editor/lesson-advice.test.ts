import type { ActivityType } from '@dreamylearn/lesson-schema';
import { buildLessonPack, SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { collectAdvice } from './lesson-advice';
import { collectChecks } from './lesson-checks';

function lessonOf(...types: ActivityType[]) {
  const activities = types.map((type, index) => ({
    ...SAMPLE_ACTIVITIES[type],
    id: `a${index + 1}`,
  }));
  return buildLessonPack({ activities });
}

describe('collectAdvice', () => {
  it('has nothing to say about an empty draft or a lesson with four formats', () => {
    expect(collectAdvice({})).toEqual([]);
    const lesson = lessonOf('tap-choice', 'tap-choice', 'sequence', 'drag-match', 'short-answer');
    expect(collectAdvice(lesson)).toEqual([]);
  });

  it('advises against more than four formats, without stopping the review', () => {
    const lesson = lessonOf(
      'tap-choice',
      'multi-choice',
      'sequence',
      'drag-match',
      'count-objects',
    );
    expect(collectAdvice(lesson)).toEqual([
      { key: 'editor.advice.manyFormats', values: { formats: 5, max: 4 } },
    ]);
    expect(collectChecks(lesson)).toEqual([]);
  });

  it('wants typing in the last two questions, without stopping the review', () => {
    expect(collectAdvice(lessonOf('tap-choice', 'short-answer', 'tap-choice'))).toEqual([]);

    const early = lessonOf('short-answer', 'tap-choice', 'tap-choice');
    expect(collectAdvice(early)).toEqual([
      { key: 'editor.advice.typedEarly', values: { number: 1 } },
    ]);
    expect(collectChecks(early)).toEqual([]);
  });
});
