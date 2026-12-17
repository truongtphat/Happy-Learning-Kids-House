import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import {
  adoptLocalProgress,
  LOCAL_PROGRESS_ADOPTED_KEY,
  rekeyProgress,
} from './adopt-local-progress';
import { progressDatabase } from './db';
import { LOCAL_CHILD_ID } from './progress-types';

const SERVER_CHILD = '11111111-1111-4111-8111-111111111111';
const OTHER_CHILD = '22222222-2222-4222-8222-222222222222';

beforeEach(async () => {
  await progressDatabase.progressEvents.clear();
  await progressDatabase.lessonProgress.clear();
  await progressDatabase.settings.clear();
});

describe('adopt local progress', () => {
  it('rekeyProgressMovesOnlyTheLocalChild', () => {
    const rows = [
      { childId: LOCAL_CHILD_ID, lessonId: 'a' },
      { childId: OTHER_CHILD, lessonId: 'b' },
    ];
    const moved = rekeyProgress(rows, LOCAL_CHILD_ID, SERVER_CHILD);
    expect(moved).toEqual([{ childId: SERVER_CHILD, lessonId: 'a' }]);
  });

  it('adoptsOnceAndRemembersIt', async () => {
    await progressDatabase.lessonProgress.put({
      childId: LOCAL_CHILD_ID,
      lessonId: 'l1',
      bestStars: 3,
      attempts: 1,
    });
    expect(await adoptLocalProgress(SERVER_CHILD)).toBe(true);
    expect(await progressDatabase.lessonProgress.get([SERVER_CHILD, 'l1'])).toMatchObject({
      bestStars: 3,
    });
    expect(await progressDatabase.settings.get(LOCAL_PROGRESS_ADOPTED_KEY)).toEqual({
      key: LOCAL_PROGRESS_ADOPTED_KEY,
      value: SERVER_CHILD,
    });

    await progressDatabase.lessonProgress.put({
      childId: LOCAL_CHILD_ID,
      lessonId: 'l2',
      bestStars: 1,
      attempts: 1,
    });
    expect(await adoptLocalProgress(OTHER_CHILD)).toBe(false);
    expect(await progressDatabase.lessonProgress.get([OTHER_CHILD, 'l2'])).toBeUndefined();
  });

  it('skipsWhenThereIsNoLocalProgress', async () => {
    expect(await adoptLocalProgress(SERVER_CHILD)).toBe(false);
    expect(await progressDatabase.settings.get(LOCAL_PROGRESS_ADOPTED_KEY)).toBeUndefined();
  });
});
