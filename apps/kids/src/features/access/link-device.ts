import { getApiClient } from '../../shared/api/api-client';
import { currentDevice } from '../metrics/count-metric';
import { callApi, type CallResult } from '../parent/call-api';
import { chooseChild } from '../parent/choose-child';
import { clearChildLocalData } from '../progress/clear-account-data';
import { runSync } from '../sync/run-sync';
import { applyServerAccess, getLinkedChildId, setLinkedChildId } from './access-store';

/** Opens this device for the child the code was made for. Needs the internet once. */
export async function linkDevice(code: string): Promise<CallResult<unknown>> {
  const previousChildId = await getLinkedChildId();
  // The old link stops working below, so its unsaved progress goes first.
  if (previousChildId) await runSync();

  const result = await callApi(
    () => getApiClient().POST('/device/link', { body: { code, deviceKind: currentDevice() } }),
    'access',
  );
  if (!result.ok) return result;

  const { childId, access } = result.data;
  if (previousChildId && previousChildId !== childId) await clearChildLocalData(previousChildId);
  await applyServerAccess(childId, access, []);
  await setLinkedChildId(childId);
  await chooseChild(childId);
  return result;
}
