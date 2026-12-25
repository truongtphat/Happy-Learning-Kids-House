import { describe, expect, it } from 'vitest';

import type { CrayonBox, CrayonKit } from './art-corner-api';
import {
  addBox,
  addColor,
  addSize,
  canRemoveSize,
  changeSize,
  isLastShownBox,
  kitProblem,
  readColor,
} from './kit-draft';

function box(change: Partial<CrayonBox> = {}): CrayonBox {
  return { id: 'a', name: { en: 'A', vi: 'A' }, colors: ['#d8433b'], shown: true, ...change };
}

const kit = (boxes: CrayonBox[], sizes = [12, 48]): CrayonKit => ({ boxes, sizes });

describe('crayon boxes', () => {
  it('has no 7th box and no 13th color', () => {
    let full = kit([]);
    for (let index = 0; index < 7; index += 1) full = addBox(full, `box-${index}`);
    expect(full.boxes).toHaveLength(6);

    const colors = Array.from({ length: 12 }, () => '#d8433b');
    expect(addColor(box({ colors }))).toHaveLength(12);
    expect(addColor(box())).toHaveLength(2);
  });

  it('keeps the last box that children see', () => {
    const hidden = box({ id: 'b', shown: false });
    expect(isLastShownBox(kit([box(), hidden]), box())).toBe(true);
    expect(isLastShownBox(kit([box(), hidden]), hidden)).toBe(false);
    expect(isLastShownBox(kit([box(), box({ id: 'c' })]), box())).toBe(false);
  });

  it('says why it cannot be saved', () => {
    expect(kitProblem(kit([box()]))).toBeUndefined();
    expect(kitProblem(kit([box({ shown: false })]))).toBe('artCorner.errors.noVisibleBox');
    expect(kitProblem(kit([box({ name: { en: 'A', vi: ' ' } })]))).toBe(
      'artCorner.errors.missingName',
    );
    expect(kitProblem(addBox(kit([box()]), 'new'))).toBeUndefined();
  });

  it('reads a color code as people write it', () => {
    expect(readColor(' D8433B ')).toBe('#d8433b');
    expect(readColor('#D8433b')).toBe('#d8433b');
    expect(readColor('#d84')).toBeUndefined();
    expect(readColor('red')).toBeUndefined();
  });
});

describe('crayon sizes', () => {
  it('stay in order', () => {
    expect(changeSize([12, 24, 48], 1, 30)).toEqual([12, 30, 48]);
    expect(changeSize([12, 24, 48], 1, 90)).toEqual([12, 47, 48]);
    expect(changeSize([12, 24, 48], 0, 1)).toEqual([6, 24, 48]);
    expect(changeSize([12, 24, 48], 2, 10)).toEqual([12, 24, 25]);
  });

  it('get a thicker one, or one in the widest gap', () => {
    expect(addSize([12, 48])).toEqual([12, 48, 68]);
    expect(addSize([12, 170])).toEqual([12, 170, 180]);
    expect(addSize([12, 20, 180])).toEqual([12, 20, 100, 180]);
  });

  it('are at least two', () => {
    expect(canRemoveSize(kit([], [12, 48]))).toBe(false);
    expect(canRemoveSize(kit([], [12, 24, 48]))).toBe(true);
  });
});
