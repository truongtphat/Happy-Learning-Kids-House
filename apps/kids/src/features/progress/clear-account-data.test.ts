import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { getActiveChildId, setActiveChildId } from './active-child';
import { clearAccountLocalData, clearChildLocalData } from './clear-account-data';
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
      { key: 'syncOwner:child-1', value: 'parent-1' },
      { key: 'rewards:child-1', value: '["first-lesson"]' },
      { key: 'path:child-1', value: 'null' },
      { key: 'activeChildId', value: 'child-1' },
    ]);
    localStorage.setItem('dreamylearn.dailyPlay.child-1', '{}');
    localStorage.setItem('dreamylearn.playDays.child-1', '{}');
    localStorage.setItem('dreamylearn.playedElsewhere.child-1', '{}');
    localStorage.setItem('dreamylearn.timeLimit.child-1', '30');
    localStorage.setItem(`dreamylearn.dailyPlay.${LOCAL_CHILD_ID}`, '{}');
    localStorage.setItem('dreamylearn.language', 'vi');

    await clearAccountLocalData();

    expect(await db.settings.toArray()).toEqual([{ key: 'activeChildId', value: LOCAL_CHILD_ID }]);
    expect(localStorage.getItem('dreamylearn.dailyPlay.child-1')).toBeNull();
    expect(localStorage.getItem('dreamylearn.playDays.child-1')).toBeNull();
    expect(localStorage.getItem('dreamylearn.playedElsewhere.child-1')).toBeNull();
    expect(localStorage.getItem('dreamylearn.timeLimit.child-1')).toBeNull();
    expect(localStorage.getItem(`dreamylearn.dailyPlay.${LOCAL_CHILD_ID}`)).not.toBeNull();
    expect(localStorage.getItem('dreamylearn.language')).toBe('vi');
  });
});

describe('clearChildLocalData', () => {
  it('removesOnlyThatChild', async () => {
    const db = await database();
    const row = { lessonId: 'l1', bestStars: 2, attempts: 1 };
    await db.lessonProgress.bulkPut([
      { ...row, childId: 'child-1' },
      { ...row, childId: 'child-2' },
    ]);
    await db.settings.bulkPut([
      { key: 'syncCursor:child-1', value: 'x' },
      { key: 'syncCursor:child-2', value: 'y' },
    ]);
    localStorage.setItem('dreamylearn.timeLimit.child-1', '30');
    localStorage.setItem('dreamylearn.timeLimit.child-2', '15');
    await setActiveChildId('child-2');

    await clearChildLocalData('child-1');

    expect((await db.lessonProgress.toArray()).map((entry) => entry.childId)).toEqual(['child-2']);
    expect(await db.settings.get('syncCursor:child-1')).toBeUndefined();
    expect(await db.settings.get('syncCursor:child-2')).toBeDefined();
    expect(localStorage.getItem('dreamylearn.timeLimit.child-1')).toBeNull();
    expect(localStorage.getItem('dreamylearn.timeLimit.child-2')).toBe('15');
    expect(await getActiveChildId()).toBe('child-2');
  });

  it('switchesToTheLocalProfileWhenThatChildWasPlaying', async () => {
    await setActiveChildId('child-1');
    await clearChildLocalData('child-1');
    expect(await getActiveChildId()).toBe(LOCAL_CHILD_ID);
  });
});

describe('drawings', () => {
  const drawing = (childId: string) => ({
    id: `drawing-${childId}`,
    childId,
    pictureId: null,
    name: null,
    lines: null,
    thumbnail: new Blob(),
    createdAt: '',
    updatedAt: '',
    lastWorkedOn: '',
  });

  it('go with the child, and stay with the child of this device', async () => {
    const db = await database();
    await Promise.all([db.drawings.clear(), db.drawingTiles.clear()]);
    for (const childId of ['child-1', 'child-2']) {
      await db.drawings.put(drawing(childId));
      await db.drawingTiles.put({ drawingId: `drawing-${childId}`, index: 0, image: new Blob() });
    }

    await clearAccountLocalData({ keepChildId: 'child-2' });

    expect((await db.drawings.toArray()).map(({ childId }) => childId)).toEqual(['child-2']);
    expect((await db.drawingTiles.toArray()).map(({ drawingId }) => drawingId)).toEqual([
      'drawing-child-2',
    ]);
  });
});
