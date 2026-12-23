import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toLocalDate } from '../../shared/date/local-date';
import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { savePlayedElsewhere } from './played-elsewhere';
import { setTimeLimitMinutes } from './time-limit';
import { isTimeUpNow } from './time-up';

vi.mock('../progress/active-child', () => ({ getActiveChildId: vi.fn() }));

const today = () => toLocalDate(new Date());

function playedHere(childId: string, minutes: number) {
  localStorage.setItem(
    `dreamylearn.playDays.${childId}`,
    JSON.stringify({ sourceId: 'a', days: [{ date: today(), seconds: minutes * 60 }] }),
  );
}

describe('isTimeUpNow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getActiveChildId).mockReset().mockResolvedValue('child-a');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('localChildIsNeverLimited', async () => {
    vi.mocked(getActiveChildId).mockResolvedValue(LOCAL_CHILD_ID);
    setTimeLimitMinutes(LOCAL_CHILD_ID, 15);
    playedHere(LOCAL_CHILD_ID, 160);
    expect(await isTimeUpNow()).toBe(false);
  });

  it('isTrueWhenPlayedPastTheLimit', async () => {
    setTimeLimitMinutes('child-a', 15);
    playedHere('child-a', 14);
    expect(await isTimeUpNow()).toBe(false);
    playedHere('child-a', 15);
    expect(await isTimeUpNow()).toBe(true);
  });

  it('countsTheOtherDevicesToo', async () => {
    setTimeLimitMinutes('child-a', 30);
    playedHere('child-a', 20);
    expect(await isTimeUpNow()).toBe(false);
    savePlayedElsewhere('child-a', { date: today(), seconds: 15 * 60 });
    expect(await isTimeUpNow()).toBe(true);
  });

  it('ignoresAnotherDaysTotalAndDamagedValues', async () => {
    setTimeLimitMinutes('child-a', 30);
    playedHere('child-a', 20);
    savePlayedElsewhere('child-a', { date: '2020-01-01', seconds: 15 * 60 });
    expect(await isTimeUpNow()).toBe(false);
    localStorage.setItem('dreamylearn.playedElsewhere.child-a', 'broken');
    expect(await isTimeUpNow()).toBe(false);
  });

  it('isNotUpWithoutStorage', async () => {
    setTimeLimitMinutes('child-a', 15);
    playedHere('child-a', 60);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(await isTimeUpNow()).toBe(false);
  });
});
