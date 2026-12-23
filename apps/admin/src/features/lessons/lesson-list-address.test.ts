import { describe, expect, it } from 'vitest';

import { lessonLinkState, readBackTo } from './lesson-list-address';

describe('lesson list address', () => {
  it('returns to the same search', () => {
    expect(readBackTo(lessonLinkState('?q=dem&status=draft'))).toBe('/lessons?q=dem&status=draft');
  });

  it('falls back to the whole list', () => {
    expect(readBackTo(null)).toBe('/lessons');
    expect(readBackTo({ backTo: 'https://elsewhere.example' })).toBe('/lessons');
  });
});
