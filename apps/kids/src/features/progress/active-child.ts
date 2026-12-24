import type { ProgressDatabase } from './db';
import { LOCAL_CHILD_ID } from './progress-types';

const ACTIVE_CHILD_KEY = 'activeChildId';

async function database() {
  const { progressDatabase } = await import('./db');
  return progressDatabase;
}

export async function getActiveChildId(): Promise<string> {
  return readActiveChildId(await database());
}

/** For use inside a transaction, which ends by itself while anything else is awaited. */
export async function readActiveChildId(db: ProgressDatabase): Promise<string> {
  const entry = await db.settings.get(ACTIVE_CHILD_KEY);
  return entry?.value ?? LOCAL_CHILD_ID;
}

export async function setActiveChildId(childId: string): Promise<void> {
  const db = await database();
  await db.settings.put({ key: ACTIVE_CHILD_KEY, value: childId });
}
