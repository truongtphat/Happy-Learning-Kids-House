import { describe, expect, it } from 'vitest';

import { createActivity } from './activity-defaults';
import {
  addActivity,
  type LessonDraft,
  moveActivity,
  removeActivity,
  setObjective,
  updateActivity,
} from './draft-ops';

function draftWith(ids: string[]): LessonDraft {
  return {
    objective: { en: 'Count to three' },
    activities: ids.map((id) => createActivity('tap-choice', id)),
  };
}

function activityIds(draft: LessonDraft): string[] {
  return (draft.activities ?? []).map((activity) => activity.id);
}

describe('draft-ops', () => {
  it('setObjective returns a new draft and leaves the input unchanged', () => {
    const draft = draftWith(['a1']);
    const next = setObjective(draft, { en: 'Say hello', vi: 'Chào' });

    expect(next.objective).toEqual({ en: 'Say hello', vi: 'Chào' });
    expect(draft.objective).toEqual({ en: 'Count to three' });
  });

  it('addActivity appends a skeleton with a unique id and keeps the others', () => {
    const draft = draftWith(['a1', 'a3']);
    const next = addActivity(draft, 'sequence');

    expect(activityIds(next)).toEqual(['a1', 'a3', 'a2']);
    expect(next.activities?.[2]?.type).toBe('sequence');
    expect(activityIds(draft)).toEqual(['a1', 'a3']);
  });

  it('removeActivity drops only the matching activity', () => {
    const draft = draftWith(['a1', 'a2', 'a3']);
    const next = removeActivity(draft, 'a2');

    expect(activityIds(next)).toEqual(['a1', 'a3']);
    expect(activityIds(draft)).toEqual(['a1', 'a2', 'a3']);
  });

  it('moveActivity swaps neighbours and ignores moves past the ends', () => {
    const draft = draftWith(['a1', 'a2', 'a3']);

    expect(activityIds(moveActivity(draft, 'a2', 'up'))).toEqual(['a2', 'a1', 'a3']);
    expect(activityIds(moveActivity(draft, 'a2', 'down'))).toEqual(['a1', 'a3', 'a2']);
    expect(activityIds(moveActivity(draft, 'a1', 'up'))).toEqual(['a1', 'a2', 'a3']);
    expect(activityIds(moveActivity(draft, 'a3', 'down'))).toEqual(['a1', 'a2', 'a3']);
    expect(activityIds(draft)).toEqual(['a1', 'a2', 'a3']);
  });

  it('updateActivity patches only the matching activity', () => {
    const draft = draftWith(['a1', 'a2']);
    const next = updateActivity(draft, 'a2', { prompt: { en: 'Which one?' } });

    expect(next.activities?.[1]?.prompt).toEqual({ en: 'Which one?' });
    expect(next.activities?.[0]).toBe(draft.activities?.[0]);
    expect(draft.activities?.[1]?.prompt).toEqual({ en: '…' });
  });
});
