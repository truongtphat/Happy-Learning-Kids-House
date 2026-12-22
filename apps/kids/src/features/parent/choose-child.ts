import { setActiveChildId } from '../progress/active-child';
import { adoptLocalProgress } from '../progress/adopt-local-progress';
import { LOCAL_CHILD_ID } from '../progress/progress-types';

// Choosing a server child is the moment the offline progress may move to them.
export async function chooseChild(childId: string): Promise<void> {
  if (childId === LOCAL_CHILD_ID) {
    await setActiveChildId(childId);
    return;
  }
  await adoptLocalProgress(childId);
  await setActiveChildId(childId);
  // Not awaited: their progress from other devices appears when it arrives, and play never waits.
  void import('../sync/run-sync').then((sync) => sync.runSyncAfterCurrent());
}
