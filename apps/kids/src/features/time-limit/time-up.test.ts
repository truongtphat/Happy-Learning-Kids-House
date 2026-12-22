import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toLocalDate } from '../../shared/date/local-date';
import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { isTimeUpNow } from './time-up';

vi.mock('../progress/active-child', () => ({ getActiveChildId: vi.fn() }));

describe('isTimeUpNow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getActiveChildId).mockReset();
  });

  it('localChildIsNeverLimited', async () => {
    vi.mocked(getActiveChildId).mockResolvedValue(LOCAL_CHILD_ID);
    localStorage.setItem('dreamylearn.timeLimit.' + LOCAL_CHILD_ID, '15');
    localStorage.setItem(
      'dreamylearn.dailyPlay.' + LOCAL_CHILD_ID,
      JSON.stringify({ date: toLocalDate(new Date()), seconds: 9999 }),
    );
    expect(await isTimeUpNow()).toBe(false);
  });

  it('isTrueWhenPlayedPastTheLimit', async () => {
    vi.mocked(getActiveChildId).mockResolvedValue('child-a');
    localStorage.setItem('dreamylearn.timeLimit.child-a', '15');
    localStorage.setItem(
      'dreamylearn.dailyPlay.child-a',
      JSON.stringify({ date: toLocalDate(new Date()), seconds: 900 }),
    );
    expect(await isTimeUpNow()).toBe(true);
  });
});
