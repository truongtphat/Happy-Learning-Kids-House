import { getActiveChildId, setActiveChildId } from './active-child';
import { LOCAL_CHILD_ID } from './progress-types';

const LOCAL_STORAGE_PREFIXES = [
  'dreamylearn.playDays.',
  'dreamylearn.playedElsewhere.',
  'dreamylearn.timeLimit.',
  // Written before play time was kept per day.
  'dreamylearn.dailyPlay.',
];
const SETTING_PREFIXES = ['syncCursor:', 'syncOwner:', 'rewards:', 'access:', 'renewals:', 'path:'];

const LINKED_CHILD_KEY = 'linkedChildId';

type ChildMatch = (childId: string) => boolean;

// After sign-out or account deletion the children's data must leave this device too.
// The local, signed-out profile is kept, and so is `keepChildId`: on a child's own device an adult
// may sign in and out, and the child goes on playing.
export async function clearAccountLocalData({ keepChildId }: { keepChildId?: string } = {}) {
  await clearChildren((childId) => childId !== LOCAL_CHILD_ID && childId !== keepChildId);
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
  await db.transaction('rw', db.drawings, db.drawingTiles, async () => {
    const drawings = await db.drawings.filter((drawing) => matches(drawing.childId)).primaryKeys();
    await db.drawingTiles.where('drawingId').anyOf(drawings).delete();
    await db.drawings.bulkDelete(drawings);
  });
  await db.settings.filter((entry) => isChildKey(entry.key, SETTING_PREFIXES, matches)).delete();
  const linked = await db.settings.get(LINKED_CHILD_KEY);
  if (linked && matches(linked.value)) await db.settings.delete(LINKED_CHILD_KEY);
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
