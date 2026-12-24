import { getActiveChildId } from './active-child';
import { mergeCompletion } from './merge';
import {
  type LessonCompletion,
  type LessonProgress,
  LOCAL_CHILD_ID,
  type NewProgressEvent,
  type ProgressEvent,
} from './progress-types';

export const PROGRESS_RECORDED_EVENT = 'dl:progress-recorded';
// Separate from the event above, which starts a sync: this one is sent by a sync.
export const PROGRESS_RECEIVED_EVENT = 'dl:progress-received';

// Dexie is loaded on first use so it stays out of the initial bundle.
async function database() {
  const { progressDatabase } = await import('./db');
  return progressDatabase;
}

export async function recordEvent(event: NewProgressEvent): Promise<ProgressEvent> {
  const db = await database();
  const childId = await getActiveChildId();
  const stored: ProgressEvent = {
    ...event,
    payload: timeForChildren(childId, event.payload),
    id: crypto.randomUUID(),
    childId,
    occurredAt: new Date().toISOString(),
  };
  await db.progressEvents.add(stored);
  return stored;
}

/** The trial without an account keeps no time: there is no adult to show it to. */
function timeForChildren(
  childId: string,
  { seconds, ...payload }: Record<string, unknown>,
): Record<string, unknown> {
  return childId === LOCAL_CHILD_ID || seconds === undefined ? payload : { ...payload, seconds };
}

export async function recordCompletion(completion: LessonCompletion): Promise<LessonProgress> {
  const db = await database();
  const childId = await getActiveChildId();
  return db
    .transaction('rw', db.progressEvents, db.lessonProgress, async () => {
      const completedAt = new Date().toISOString();
      await db.progressEvents.add({
        id: crypto.randomUUID(),
        childId,
        lessonId: completion.lessonId,
        lessonVersion: completion.lessonVersion,
        type: 'completed',
        payload: timeForChildren(childId, {
          stars: completion.stars,
          seconds: completion.seconds,
        }),
        occurredAt: completedAt,
      });
      const existing = await db.lessonProgress.get([childId, completion.lessonId]);
      const merged = mergeCompletion(existing, {
        childId,
        lessonId: completion.lessonId,
        stars: completion.stars,
        completedAt,
      });
      await db.lessonProgress.put(merged);
      return merged;
    })
    .then((merged) => {
      window.dispatchEvent(new Event(PROGRESS_RECORDED_EVENT));
      return merged;
    });
}

export async function getAllLessonProgress(): Promise<LessonProgress[]> {
  const db = await database();
  const childId = await getActiveChildId();
  return db.lessonProgress.where('childId').equals(childId).toArray();
}

export async function getPendingEvents(limit = 100, childId?: string): Promise<ProgressEvent[]> {
  const db = await database();
  return db.progressEvents
    .orderBy('occurredAt')
    .filter((event) => !event.syncedAt && (childId === undefined || event.childId === childId))
    .limit(limit)
    .toArray();
}

export async function markEventsSynced(ids: string[], syncedAt: string): Promise<void> {
  const db = await database();
  await db.progressEvents.bulkUpdate(ids.map((id) => ({ key: id, changes: { syncedAt } })));
}

export async function putLessonProgress(rows: LessonProgress[]): Promise<void> {
  const db = await database();
  await db.transaction('rw', db.lessonProgress, async () => {
    await db.lessonProgress.bulkPut(rows);
  });
  window.dispatchEvent(new Event(PROGRESS_RECEIVED_EVENT));
}

export async function getSetting(key: string): Promise<string | undefined> {
  const db = await database();
  return (await db.settings.get(key))?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await database();
  await db.settings.put({ key, value });
}
