import 'fake-indexeddb/auto';

import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { progressDatabase } from './db';
import { putLessonProgress } from './progress-store';
import { LOCAL_CHILD_ID } from './progress-types';
import { useLessonProgress } from './use-lesson-progress';

const LESSON = { childId: LOCAL_CHILD_ID, lessonId: 'lesson-a', bestStars: 3, attempts: 1 };

beforeEach(async () => {
  await progressDatabase.lessonProgress.clear();
});

describe('useLessonProgress', () => {
  it('showsProgressThatArrivesWhileTheScreenIsOpen', async () => {
    const { result } = renderHook(() => useLessonProgress());
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.progress).toEqual({});

    await putLessonProgress([LESSON]);

    await waitFor(() => expect(result.current.progress).toEqual({ 'lesson-a': LESSON }));
  });
});
