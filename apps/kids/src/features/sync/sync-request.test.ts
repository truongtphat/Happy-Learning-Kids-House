import { describe, expect, it } from 'vitest';

import type { ProgressEvent } from '../progress/progress-types';
import { buildSyncRequest } from './sync-request';

const event: ProgressEvent = {
  id: '11111111-1111-4111-8111-111111111111',
  childId: 'child-1',
  lessonId: 'lesson-a',
  lessonVersion: 2,
  type: 'completed',
  payload: { stars: 3 },
  occurredAt: '2026-12-17T10:00:00.000Z',
  syncedAt: undefined,
};

const PLAY_TIME = { sourceId: 'source-1', today: '2026-12-17', days: [] };

describe('buildSyncRequest', () => {
  it('mapsEventsWithoutLocalFields', () => {
    const request = buildSyncRequest('child-1', null, [event], PLAY_TIME);

    expect(request.childId).toBe('child-1');
    expect(request.since).toBeNull();
    expect(request.events).toEqual([
      {
        id: event.id,
        lessonId: 'lesson-a',
        lessonVersion: 2,
        activityId: null,
        type: 'completed',
        payload: { stars: 3 },
        occurredAt: '2026-12-17T10:00:00.000Z',
      },
    ]);
    expect(request.events?.[0]).not.toHaveProperty('childId');
    expect(request.events?.[0]).not.toHaveProperty('syncedAt');
  });

  it('fills in what a day from before the Art corner does not have', () => {
    const days = [{ date: '2026-12-16', seconds: 60 }];
    const { playTime } = buildSyncRequest('child-1', null, [], { ...PLAY_TIME, days });
    expect(playTime?.days).toEqual([
      { date: '2026-12-16', seconds: 60, artSeconds: 0, drawings: 0 },
    ]);
  });

  it('always tells the date of this device, also without play time', () => {
    expect(buildSyncRequest('child-1', null, [], PLAY_TIME)).toHaveProperty('playTime', PLAY_TIME);
  });
});
