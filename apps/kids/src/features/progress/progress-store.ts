import { mergeCompletion } from './merge';
import {
  type LessonCompletion,
  type LessonProgress,
  LOCAL_CHILD_ID,
  type NewProgressEvent,
  type ProgressEvent,
} from './progress-types';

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
    childId: LOCAL_CHILD_ID,
    occurredAt: new Date().toISOString(),
  };
  await db.progressEvents.add(stored);
  return stored;
}

export async function recordCompletion(completion: LessonCompletion): Promise<LessonProgress> {
  const db = await database();
  return db.transaction('rw', db.progressEvents, db.lessonProgress, async () => {
    const completedAt = new Date().toISOString();
    await db.progressEvents.add({
      id: crypto.randomUUID(),
      childId: LOCAL_CHILD_ID,
      lessonId: completion.lessonId,
      lessonVersion: completion.lessonVersion,
      type: 'completed',
      payload: { stars: completion.stars },
      occurredAt: completedAt,
    });
    const existing = await db.lessonProgress.get([LOCAL_CHILD_ID, completion.lessonId]);
    const merged = mergeCompletion(existing, {
      childId: LOCAL_CHILD_ID,
      lessonId: completion.lessonId,
      stars: completion.stars,
      completedAt,
    });
    await db.lessonProgress.put(merged);
    return merged;
  });
}

export async function getAllLessonProgress(): Promise<LessonProgress[]> {
  const db = await database();
  return db.lessonProgress.where('childId').equals(LOCAL_CHILD_ID).toArray();
}

export async function getPendingEvents(limit = 100): Promise<ProgressEvent[]> {
  const db = await database();
  return db.progressEvents
    .orderBy('occurredAt')
    .filter((event) => !event.syncedAt)
    .limit(limit)
    .toArray();
}

export async function markEventsSynced(ids: string[], syncedAt: string): Promise<void> {
  const db = await database();
  await db.progressEvents.bulkUpdate(ids.map((id) => ({ key: id, changes: { syncedAt } })));
}
