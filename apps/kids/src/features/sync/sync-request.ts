import type { components } from '@dreamylearn/api-client';

import type { PendingRenewal } from '../access/access-state';
import type { ProgressEvent } from '../progress/progress-types';

export type SyncEvent = components['schemas']['SyncEvent'];
export type SyncRequest = components['schemas']['SyncRequest'];
export type PlayTime = components['schemas']['PlayTime'];

export function toSyncEvent(event: ProgressEvent): SyncEvent {
  return {
    id: event.id,
    lessonId: event.lessonId,
    lessonVersion: event.lessonVersion,
    activityId: event.activityId ?? null,
    type: event.type,
    payload: event.payload,
    occurredAt: event.occurredAt,
  };
}

export function buildSyncRequest(
  childId: string,
  since: string | null,
  events: ProgressEvent[],
  playTime: PlayTime,
  renewals: PendingRenewal[] = [],
): SyncRequest {
  return {
    childId,
    since,
    events: events.map(toSyncEvent),
    playTime,
    ...(renewals.length > 0 ? { renewals } : {}),
  };
}
