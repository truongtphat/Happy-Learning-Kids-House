import { getLinkedChildId } from '../access/access-store';
import { setActiveChildId } from '../progress/active-child';
import { clearAccountLocalData } from '../progress/clear-account-data';
import { countDrawings } from '../progress/count-drawings';
import { getPendingEvents } from '../progress/progress-store';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { runSync } from '../sync/run-sync';
import { logout } from './session';

/** What would be lost, so the adult is asked once about all of it. */
export type SignOutLosses = { unsavedProgress: boolean; drawings: number };
export type SignOutResult = 'signedOut' | SignOutLosses;

/**
 * Signs out and removes the children's data from this device. Progress that never reached the
 * server and all drawings would be lost, so it stops and says so unless `discardUnsaved` is set. The child this device
 * is linked to stays: they play without anyone being signed in.
 */
export async function signOut({ discardUnsaved = false } = {}): Promise<SignOutResult> {
  const linkedChildId = await getLinkedChildId();
  if (!discardUnsaved) {
    await runSync();
    const losses = {
      unsavedProgress: await hasUnsavedProgress(linkedChildId),
      drawings: await countDrawings({ exceptChildId: linkedChildId }),
    };
    if (losses.unsavedProgress || losses.drawings > 0) return losses;
  }
  try {
    await clearAccountLocalData({ keepChildId: linkedChildId });
    if (linkedChildId) await setActiveChildId(linkedChildId);
  } finally {
    // Offline the request fails: this app forgets the session, the server ends it only when reached.
    await logout().catch(() => undefined);
  }
  return 'signedOut';
}

async function hasUnsavedProgress(linkedChildId: string | undefined): Promise<boolean> {
  const pending = await getPendingEvents(Number.MAX_SAFE_INTEGER);
  return pending.some(
    (event) => event.childId !== LOCAL_CHILD_ID && event.childId !== linkedChildId,
  );
}
