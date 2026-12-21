import { LOCAL_CHILD_ID } from './progress-types';

const LOCAL_STORAGE_PREFIXES = ['dreamylearn.dailyPlay.', 'dreamylearn.timeLimit.'];
const SETTING_PREFIXES = ['syncCursor:', 'rewards:'];

// After the account is deleted on the server, the children's data must leave this device too.
// The local, signed-out profile is kept.
export async function clearAccountLocalData(): Promise<void> {
  const { progressDatabase } = await import('./db');
  await progressDatabase.progressEvents.where('childId').notEqual(LOCAL_CHILD_ID).delete();
  await progressDatabase.lessonProgress.where('childId').notEqual(LOCAL_CHILD_ID).delete();
  await progressDatabase.settings
    .filter((entry) => SETTING_PREFIXES.some((prefix) => entry.key.startsWith(prefix)))
    .delete();
  clearChildKeysFromLocalStorage();
}

function clearChildKeysFromLocalStorage(): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
    for (const key of keys) {
      const isChildKey = LOCAL_STORAGE_PREFIXES.some((prefix) => key?.startsWith(prefix));
      if (key && isChildKey && !key.endsWith(`.${LOCAL_CHILD_ID}`)) localStorage.removeItem(key);
    }
  } catch {
    // Storage unavailable: nothing was stored there.
  }
}
