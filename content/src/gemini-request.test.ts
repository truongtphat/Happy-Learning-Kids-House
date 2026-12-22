import { describe, expect, it } from 'vitest';

import { buildImageRequest } from './art-prompts';

describe('buildImageRequest', () => {
  it('says the attached picture is only a style reference', () => {
    const request = buildImageRequest('an ear', true);
    expect(request).toContain('Generate an image: an ear');
    expect(request).toContain('only as a style reference');
  });

  it('does not mention a picture when none is attached', () => {
    expect(buildImageRequest('an ear', false)).toBe('Generate an image: an ear');
  });
});
