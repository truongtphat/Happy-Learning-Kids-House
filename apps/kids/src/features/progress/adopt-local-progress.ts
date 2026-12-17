import { progressDatabase } from './db';
import { LOCAL_CHILD_ID } from './progress-types';

export const LOCAL_PROGRESS_ADOPTED_KEY = 'localProgressAdopted';

type ChildScoped = { childId: string };

// Pure: returns copies of the rows that belonged to `from`, now owned by `to`.
export function rekeyProgress<Row extends ChildScoped>(
  rows: Row[],
  from: string,
  to: string,
): Row[] {
  return rows.filter((row) => row.childId === from).map((row) => ({ ...row, childId: to }));
}

// Moves the offline profile's progress to a server child, once per device.
export async function adoptLocalProgress(serverChildId: string): Promise<boolean> {
  const db = progressDatabase;
  return db.transaction('rw', db.progressEvents, db.lessonProgress, db.settings, async () => {
    if (await db.settings.get(LOCAL_PROGRESS_ADOPTED_KEY)) return false;

    const localEvents = await db.progressEvents.where('childId').equals(LOCAL_CHILD_ID).toArray();
    const localLessons = await db.lessonProgress.where('childId').equals(LOCAL_CHILD_ID).toArray();
    if (localEvents.length === 0 && localLessons.length === 0) return false;

    await db.progressEvents.bulkPut(rekeyProgress(localEvents, LOCAL_CHILD_ID, serverChildId));
    for (const lesson of localLessons) {
      await db.lessonProgress.delete([LOCAL_CHILD_ID, lesson.lessonId]);
    }
    await db.lessonProgress.bulkPut(rekeyProgress(localLessons, LOCAL_CHILD_ID, serverChildId));
    await db.settings.put({ key: LOCAL_PROGRESS_ADOPTED_KEY, value: serverChildId });
    return true;
  });
}
