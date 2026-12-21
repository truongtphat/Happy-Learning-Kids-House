import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { clearAccountLocalData } from './clear-account-data';
import { LOCAL_CHILD_ID } from './progress-types';

async function database() {
  const { progressDatabase } = await import('./db');
  return progressDatabase;
}

beforeEach(async () => {
  const db = await database();
  await Promise.all([db.progressEvents.clear(), db.lessonProgress.clear(), db.settings.clear()]);
  localStorage.clear();
});

describe('clearAccountLocalData', () => {
  it('removesSyncedChildrenButKeepsTheLocalProfile', async () => {
    const db = await database();
    const row = { lessonId: 'l1', bestStars: 2, attempts: 1 };
    await db.lessonProgress.bulkPut([
      { ...row, childId: 'child-1' },
      { ...row, childId: LOCAL_CHILD_ID },
    ]);
    await db.progressEvents.bulkPut(
      ['child-1', LOCAL_CHILD_ID].map((childId, index) => ({
        id: `e${index}`,
        childId,
        lessonId: 'l1',
        lessonVersion: 1,
        type: 'started' as const,
        payload: {},
        occurredAt: '2026-12-20T10:00:00.000Z',
      })),
    );

    await clearAccountLocalData();

    expect((await db.lessonProgress.toArray()).map((entry) => entry.childId)).toEqual([
      LOCAL_CHILD_ID,
    ]);
    expect((await db.progressEvents.toArray()).map((entry) => entry.childId)).toEqual([
      LOCAL_CHILD_ID,
    ]);
  });

  it('removesCursorsRewardsAndPerChildLocalStorage', async () => {
    const db = await database();
    await db.settings.bulkPut([
      { key: 'syncCursor:child-1', value: 'x' },
      { key: 'rewards:child-1', value: '["first-lesson"]' },
      { key: 'activeChildId', value: 'child-1' },
    ]);
    localStorage.setItem('dreamylearn.dailyPlay.child-1', '{}');
    localStorage.setItem('dreamylearn.timeLimit.child-1', '30');
    localStorage.setItem(`dreamylearn.dailyPlay.${LOCAL_CHILD_ID}`, '{}');
    localStorage.setItem('dreamylearn.language', 'vi');

    await clearAccountLocalData();

    expect((await db.settings.toArray()).map((entry) => entry.key)).toEqual(['activeChildId']);
    expect(localStorage.getItem('dreamylearn.dailyPlay.child-1')).toBeNull();
    expect(localStorage.getItem('dreamylearn.timeLimit.child-1')).toBeNull();
    expect(localStorage.getItem(`dreamylearn.dailyPlay.${LOCAL_CHILD_ID}`)).not.toBeNull();
    expect(localStorage.getItem('dreamylearn.language')).toBe('vi');
  });
});
