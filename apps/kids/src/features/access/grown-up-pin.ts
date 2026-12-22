import { getSetting, setSetting } from '../progress/progress-store';

export type PinCheck = 'right' | 'wrong' | 'wait';

type PinTries = { wrong: number; waitUntil?: number };

const TRIES_KEY = 'grownUpPinTries';
const MAX_WRONG = 5;
const WAIT_MS = 5 * 60_000;
const SCHEME = 'pbkdf2-sha256';

/** Checks the PIN without internet. After 5 wrong tries it waits 5 minutes, also after a reload. */
export async function checkGrownUpPin(
  pin: string,
  storedHash: string,
  now = Date.now(),
): Promise<PinCheck> {
  const tries = await readTries();
  if (tries.waitUntil !== undefined && now < tries.waitUntil) return 'wait';

  if (await matchesPinHash(pin, storedHash)) {
    await saveTries({ wrong: 0 });
    return 'right';
  }
  const wrong = (tries.waitUntil === undefined ? tries.wrong : 0) + 1;
  await saveTries(wrong >= MAX_WRONG ? { wrong, waitUntil: now + WAIT_MS } : { wrong });
  return wrong >= MAX_WRONG ? 'wait' : 'wrong';
}

// The same format as the API's GrownUpPin: scheme$iterations$salt$hash.
export async function matchesPinHash(pin: string, storedHash: string): Promise<boolean> {
  const [scheme, iterations, salt, expected] = storedHash.split('$');
  if (scheme !== SCHEME || !iterations || !salt || !expected) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: Number(iterations) },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits))) === expected;
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function readTries(): Promise<PinTries> {
  try {
    return JSON.parse((await getSetting(TRIES_KEY)) ?? '') as PinTries;
  } catch {
    return { wrong: 0 };
  }
}

function saveTries(tries: PinTries): Promise<void> {
  return setSetting(TRIES_KEY, JSON.stringify(tries));
}
