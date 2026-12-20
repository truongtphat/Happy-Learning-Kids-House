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

describe('buildSyncRequest', () => {
  it('mapsEventsWithoutLocalFields', () => {
    const request = buildSyncRequest('child-1', null, [event]);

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

  it('includesPlayDayWhenGiven', () => {
    const request = buildSyncRequest('child-1', null, [], { date: '2026-12-17', seconds: 90 });

    expect(request).toHaveProperty('playDay', { date: '2026-12-17', seconds: 90 });
  });

  it('omitsPlayDayWhenAbsent', () => {
    const request = buildSyncRequest('child-1', null, [event]);

    expect(request).not.toHaveProperty('playDay');
  });
});
