import { buildLessonPack } from '@dreamylearn/lesson-schema/testing';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { type LessonDraft } from './draft-ops';
import { parseIssue } from './schema-issue';
import { useValidationIssues } from './use-validation';

describe('useValidationIssues', () => {
  it('reports errors with their paths for an empty draft', () => {
    const { result } = renderHook(() => useValidationIssues({}, 0));

    expect(result.current.length).toBeGreaterThan(0);
    expect(result.current.map((issue) => issue.path)).toContain('objective.en');
  });

  it('reports no errors for a valid pack once the draft settles', async () => {
    const { result, rerender } = renderHook(
      ({ draft }: { draft: LessonDraft }) => useValidationIssues(draft, 0),
      { initialProps: { draft: {} as LessonDraft } },
    );

    rerender({ draft: buildLessonPack() });

    await waitFor(() => expect(result.current).toEqual([]));
  });
});

describe('parseIssue', () => {
  it('splits the path from the message and reads the activity index', () => {
    expect(parseIssue('activities.2.choices: must have exactly one correct choice')).toEqual({
      path: 'activities.2.choices',
      message: 'must have exactly one correct choice',
      activityIndex: 2,
    });
  });

  it('leaves the activity index empty for lesson-level paths', () => {
    expect(parseIssue('objective.en: Required')).toEqual({
      path: 'objective.en',
      message: 'Required',
      activityIndex: undefined,
    });
  });
});
