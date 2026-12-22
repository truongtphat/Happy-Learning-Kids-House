import type { components } from '@dreamylearn/api-client';

import { getActiveChildId } from '../progress/active-child';
import { getSetting, setSetting } from '../progress/progress-store';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { setTimeLimitMinutes } from '../time-limit/time-limit';
import {
  type AccessState,
  isOpen,
  latestEnd,
  type PendingRenewal,
  type StoredAccess,
} from './access-state';

type ServerAccess = components['schemas']['ChildAccess'];

const LATEST_TIME_KEY = 'accessLatestTime';
const LINKED_CHILD_KEY = 'linkedChildId';

const accessKey = (childId: string) => `access:${childId}`;
const renewalsKey = (childId: string) => `renewals:${childId}`;

/** Decides what the active child may open now. Storage problems leave only the demo lessons. */
export async function getAccessState(now = new Date()): Promise<AccessState> {
  try {
    const childId = await getActiveChildId();
    if (childId === LOCAL_CHILD_ID) return 'demo';
    const access = await getStoredAccess(childId);
    return isOpen(access, await latestTimeSeen(now)) ? 'open' : 'closed';
  } catch {
    return 'demo';
  }
}

// Turning the clock back must not extend a pass, so time on this device never runs backwards.
async function latestTimeSeen(now: Date): Promise<Date> {
  const stored = Date.parse((await getSetting(LATEST_TIME_KEY)) ?? '');
  if (stored > now.getTime()) return new Date(stored);
  await setSetting(LATEST_TIME_KEY, now.toISOString());
  return now;
}

export async function getStoredAccess(childId: string): Promise<StoredAccess | undefined> {
  return readJson<StoredAccess>(accessKey(childId));
}

export async function savePassEnd(childId: string, endsAt: string | undefined): Promise<void> {
  const access = await getStoredAccess(childId);
  // A renewal made here that the server has not seen yet still counts.
  const waiting = (await getPendingRenewals(childId)).map((renewal) => renewal.endsAt);
  const latest = latestEnd([endsAt, ...waiting]);
  await setSetting(accessKey(childId), JSON.stringify({ ...access, endsAt: latest }));
}

/** Stores the server's answer and drops the renewals it has just received. */
export async function applyServerAccess(
  childId: string,
  access: ServerAccess,
  sentRenewals: PendingRenewal[],
): Promise<void> {
  const sentIds = new Set(sentRenewals.map((renewal) => renewal.id));
  const waiting = (await getPendingRenewals(childId)).filter((renewal) => !sentIds.has(renewal.id));
  const stored: StoredAccess = {
    endsAt: latestEnd([access.endsAt ?? undefined, ...waiting.map((renewal) => renewal.endsAt)]),
    pinHash: access.grownUpPinHash ?? undefined,
  };
  await setSetting(renewalsKey(childId), JSON.stringify(waiting));
  await setSetting(accessKey(childId), JSON.stringify(stored));
  await setSetting(LATEST_TIME_KEY, access.serverTime);
  setTimeLimitMinutes(childId, Number(access.dailyLimitMinutes));
}

/** An adult renewed on this device: open now, tell the server at the next sync. */
export async function renewOnDevice(
  childId: string,
  endsAt: Date,
  now = new Date(),
): Promise<void> {
  const renewal: PendingRenewal = {
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    endsAt: endsAt.toISOString(),
  };
  const pending = await getPendingRenewals(childId);
  await setSetting(renewalsKey(childId), JSON.stringify([...pending, renewal]));
  await savePassEnd(childId, (await getStoredAccess(childId))?.endsAt);
  // The adult is here and the clock may have been wrong before, so their time counts.
  await setSetting(LATEST_TIME_KEY, now.toISOString());
}

export async function getPendingRenewals(childId: string): Promise<PendingRenewal[]> {
  return (await readJson<PendingRenewal[]>(renewalsKey(childId))) ?? [];
}

/** The child this device was opened for from an adult's device, if any. */
export async function getLinkedChildId(): Promise<string | undefined> {
  return getSetting(LINKED_CHILD_KEY);
}

export async function setLinkedChildId(childId: string): Promise<void> {
  await setSetting(LINKED_CHILD_KEY, childId);
}

async function readJson<T>(key: string): Promise<T | undefined> {
  const raw = await getSetting(key);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}
