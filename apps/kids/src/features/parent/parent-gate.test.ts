import { describe, expect, it } from 'vitest';

import { checkGateAnswer, createGateChallenge } from './parent-gate';

describe('parent gate', () => {
  it('createsAMultiplicationOfSixToNine', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const challenge = createGateChallenge(() => seed / 200);
      expect(challenge.a).toBeGreaterThanOrEqual(6);
      expect(challenge.a).toBeLessThanOrEqual(9);
      expect(challenge.b).toBeGreaterThanOrEqual(6);
      expect(challenge.b).toBeLessThanOrEqual(9);
      expect(challenge.answer).toBe(challenge.a * challenge.b);
    }
  });

  it('acceptsOnlyTheExactAnswer', () => {
    const challenge = { a: 6, b: 7, answer: 42 };
    expect(checkGateAnswer(challenge, '42')).toBe(true);
    expect(checkGateAnswer(challenge, ' 42 ')).toBe(true);
    expect(checkGateAnswer(challenge, '41')).toBe(false);
    expect(checkGateAnswer(challenge, '')).toBe(false);
    expect(checkGateAnswer(challenge, '4 2')).toBe(false);
    expect(checkGateAnswer(challenge, '42.0')).toBe(false);
  });
});
