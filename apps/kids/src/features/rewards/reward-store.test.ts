import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { progressDatabase } from '../progress/db';
import { getEarnedRewards, saveEarnedRewards } from './reward-store';

const CHILD = 'local-child';

beforeEach(async () => {
  await progressDatabase.settings.clear();
});

describe('reward store', () => {
  it('unionsAndNeverRemoves', async () => {
    await saveEarnedRewards(CHILD, [{ rewardSlug: 'a' }]);
    await saveEarnedRewards(CHILD, [{ rewardSlug: 'b' }]);
    expect(await getEarnedRewards(CHILD)).toEqual(['a', 'b']);

    await saveEarnedRewards(CHILD, []);
    expect(await getEarnedRewards(CHILD)).toEqual(['a', 'b']);
  });

  it('badValueReadsEmpty', async () => {
    await progressDatabase.settings.put({ key: `rewards:${CHILD}`, value: 'not json' });
    expect(await getEarnedRewards(CHILD)).toEqual([]);
  });
});
