import { getActiveChildId } from './active-child';
import { mergeCompletion } from './merge';
import {
  type LessonCompletion,
  type LessonProgress,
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
  const stored: ProgressEvent = {
    ...event,
    id: crypto.randomUUID(),
    childId: await getActiveChildId(),
    occurredAt: new Date().toISOString(),
  };
  await db.progressEvents.add(stored);
  return stored;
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
        payload: { stars: completion.stars },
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
