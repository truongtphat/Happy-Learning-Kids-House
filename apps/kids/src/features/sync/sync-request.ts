import type { components } from '@dreamylearn/api-client';

import type { ProgressEvent } from '../progress/progress-types';

export type SyncEvent = components['schemas']['SyncEvent'];
export type SyncRequest = components['schemas']['SyncRequest'];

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
  playDay?: SyncRequest['playDay'],
): SyncRequest {
  return { childId, since, events: events.map(toSyncEvent), ...(playDay ? { playDay } : {}) };
}
