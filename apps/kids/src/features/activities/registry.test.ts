import { ACTIVITY_TYPES } from '@dreamylearn/lesson-schema';
import { SAMPLE_ACTIVITIES } from '@dreamylearn/lesson-schema/testing';
import { describe, expect, it } from 'vitest';

import { getTemplate } from './registry';

describe('activity registry', () => {
  it('every activity type has its template', () => {
    for (const type of [
      'listen-and-pick',
      'tap-choice',
      'drag-match',
      'count-objects',
      'sequence',
    ]) {
      expect(getTemplate(type)?.type).toBe(type);
    }
  });

  it('returns undefined for an unknown type', () => {
    expect(getTemplate('dance')).toBeUndefined();
  });

  it.each(ACTIVITY_TYPES)('%s has rules, a pose and a view', async (type) => {
    const template = getTemplate(type)!;
    const activity = SAMPLE_ACTIVITIES[type];
    const nothingYet = template.emptyAnswer(activity);
    expect(template.isComplete(activity, nothingYet)).toBe(false);
    expect(template.isCorrect(activity, nothingYet, 'en')).toBe(false);
    expect(template.pose).toBeTruthy();
    expect(await template.loadView()).toBeTypeOf('function');
  });
});
