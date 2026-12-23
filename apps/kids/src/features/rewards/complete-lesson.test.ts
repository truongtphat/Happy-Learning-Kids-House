import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAllLessonProgress } from '../progress';
import { setActiveChildId } from '../progress/active-child';
import { progressDatabase } from '../progress/db';
import * as progressStore from '../progress/progress-store';
import { completeLesson } from './complete-lesson';
import { saveEarnedRewards } from './reward-store';

const CHILD = 'child-1';
const finish = (lessonId: string, stars: number) =>
  completeLesson({ lessonId, lessonVersion: 1, stars });

beforeEach(async () => {
  await Promise.all(progressDatabase.tables.map((table) => table.clear()));
  await setActiveChildId(CHILD);
});

describe('completeLesson', () => {
  it('announces a sticker once, not again on a replay', async () => {
    expect(await finish('a', 1)).toEqual(['first-lesson']);
    expect(await finish('a', 1)).toEqual([]);
    expect(await finish('b', 2)).toEqual([]);
  });

  it('announces two at once', async () => {
    expect(await finish('a', 3)).toEqual(['first-lesson', 'three-stars']);
  });

  it('announces three stars reached on a replay', async () => {
    await finish('a', 1);
    expect(await finish('a', 3)).toEqual(['three-stars']);
  });

  it('counts lessons, not tries', async () => {
    for (const lessonId of ['a', 'b', 'c', 'd', 'd']) await finish(lessonId, 1);
    expect(await finish('e', 1)).toEqual(['five-lessons']);
  });

  it('stays quiet about a sticker the server already gave', async () => {
    await saveEarnedRewards(CHILD, [{ rewardSlug: 'first-lesson' }]);
    expect(await finish('a', 1)).toEqual([]);
  });

  it('still saves the lesson when the stickers cannot be read', async () => {
    const read = vi.spyOn(progressStore, 'getSetting').mockRejectedValue(new Error('broken'));
    await progressDatabase.settings.where('key').startsWith('rewards:').delete();
    await finish('a', 1);
    read.mockRestore();
    expect(await getAllLessonProgress()).toHaveLength(1);
  });
});
