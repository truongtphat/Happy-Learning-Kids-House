import { describe, expect, it } from 'vitest';

import { getTemplate } from './registry';

describe('activity registry', () => {
  it('every activity type has its template', () => {
    for (const type of [
      'listen-and-pick',
      'tap-choice',
      'drag-match',
      'count-objects',
      'sequence',
    ]) {
      expect(getTemplate(type)?.type).toBe(type);
    }
  });

  it('returns undefined for an unknown type', () => {
    expect(getTemplate('dance')).toBeUndefined();
  });
});
