import { clearAccountLocalData } from '../progress/clear-account-data';
import { getPendingEvents } from '../progress/progress-store';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { runSync } from '../sync/run-sync';
import { logout } from './session';

export type SignOutResult = 'signedOut' | 'unsavedProgress';

/**
 * Signs out and removes the children's data from this device. Progress that never reached the
 * server would be lost, so it stops and says so unless `discardUnsaved` is set.
 */
export async function signOut({ discardUnsaved = false } = {}): Promise<SignOutResult> {
  if (!discardUnsaved) {
    await runSync();
    if (await hasUnsavedProgress()) return 'unsavedProgress';
  }
  try {
    await clearAccountLocalData();
  } finally {
    // Offline the request fails: this app forgets the session, the server ends it only when reached.
    await logout().catch(() => undefined);
  }
  return 'signedOut';
}

async function hasUnsavedProgress(): Promise<boolean> {
  const pending = await getPendingEvents(Number.MAX_SAFE_INTEGER);
  return pending.some((event) => event.childId !== LOCAL_CHILD_ID);
}
