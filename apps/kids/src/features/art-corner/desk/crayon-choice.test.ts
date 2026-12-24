import { describe, expect, it } from 'vitest';

import { ART_CORNER } from '../testing';
import { crayonOf, startChoice } from './crayon-choice';

describe('startChoice', () => {
  it('starts with the first color and the middle size', () => {
    const choice = startChoice(ART_CORNER);
    expect(choice).toEqual({ boxId: 'bright', color: '#d8433b', size: 1, erasing: false });
    expect(crayonOf(choice, ART_CORNER.sizes).size).toBe(24);
  });

  it('goes on with the last crayon, but never with the eraser', () => {
    const last = { boxId: 'soft', color: '#fae7a0', size: 2, erasing: true };
    expect(startChoice(ART_CORNER, last)).toEqual({ ...last, erasing: false });
  });

  it('takes the first crayon when the last one is gone', () => {
    const last = { boxId: 'gone', color: '#000000', size: 5, erasing: false };
    expect(startChoice(ART_CORNER, last)).toEqual({
      boxId: 'bright',
      color: '#d8433b',
      size: 2,
      erasing: false,
    });
  });
});
