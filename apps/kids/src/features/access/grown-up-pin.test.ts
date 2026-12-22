import 'fake-indexeddb/auto';

import { beforeEach, describe, expect, it } from 'vitest';

import { progressDatabase } from '../progress/db';
import { checkGrownUpPin, matchesPinHash } from './grown-up-pin';

const PIN = '493817';
// Made with another PBKDF2 implementation (fewer rounds than the API uses, to keep the test quick).
const HASH =
  'pbkdf2-sha256$1000$MDEyMzQ1Njc4OWFiY2RlZg==$3BlO9bDf6ett/AP3hWl17hF7MtZMnoQajntjCTip4rQ=';
const MINUTE = 60_000;

beforeEach(() => progressDatabase.settings.clear());

describe('grown-up PIN', () => {
  it('matchesTheServersFormat', async () => {
    expect(await matchesPinHash(PIN, HASH)).toBe(true);
    expect(await matchesPinHash('493818', HASH)).toBe(false);
    expect(await matchesPinHash(PIN, 'something-else')).toBe(false);
  });

  it('waitsFiveMinutesAfterFiveWrongTries', async () => {
    for (let attempt = 1; attempt < 5; attempt++) {
      expect(await checkGrownUpPin('000001', HASH, 0)).toBe('wrong');
    }
    expect(await checkGrownUpPin('000001', HASH, 0)).toBe('wait');
    expect(await checkGrownUpPin(PIN, HASH, 4 * MINUTE)).toBe('wait');
    expect(await checkGrownUpPin(PIN, HASH, 5 * MINUTE)).toBe('right');
  });

  it('theRightPinForgetsWrongTries', async () => {
    for (let attempt = 1; attempt < 5; attempt++) await checkGrownUpPin('000001', HASH, 0);
    expect(await checkGrownUpPin(PIN, HASH, 0)).toBe('right');
    expect(await checkGrownUpPin('000001', HASH, 0)).toBe('wrong');
  });
});
