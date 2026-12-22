import { getActiveChildId, setActiveChildId } from './active-child';
import { LOCAL_CHILD_ID } from './progress-types';

const LOCAL_STORAGE_PREFIXES = ['dreamylearn.dailyPlay.', 'dreamylearn.timeLimit.'];
const SETTING_PREFIXES = ['syncCursor:', 'syncOwner:', 'rewards:'];

type ChildMatch = (childId: string) => boolean;

// After sign-out or account deletion the children's data must leave this device too.
// The local, signed-out profile is kept.
export async function clearAccountLocalData(): Promise<void> {
  await clearChildren((childId) => childId !== LOCAL_CHILD_ID);
}

export async function clearChildLocalData(childId: string): Promise<void> {
  await clearChildren((candidate) => candidate === childId);
}

async function clearChildren(matches: ChildMatch): Promise<void> {
  const { progressDatabase: db } = await import('./db');
  // Leave the child first, so nothing new is recorded for them while their rows are removed.
  if (matches(await getActiveChildId())) await setActiveChildId(LOCAL_CHILD_ID);
  await db.progressEvents.filter((event) => matches(event.childId)).delete();
  await db.lessonProgress.filter((row) => matches(row.childId)).delete();
  await db.settings.filter((entry) => isChildKey(entry.key, SETTING_PREFIXES, matches)).delete();
  clearLocalStorage(matches);
}

function clearLocalStorage(matches: ChildMatch): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
    for (const key of keys) {
      if (key && isChildKey(key, LOCAL_STORAGE_PREFIXES, matches)) localStorage.removeItem(key);
    }
  } catch {
    // Storage unavailable: nothing was stored there.
  }
}

function isChildKey(key: string, prefixes: string[], matches: ChildMatch): boolean {
  const prefix = prefixes.find((candidate) => key.startsWith(candidate));
  return prefix !== undefined && matches(key.slice(prefix.length));
}
