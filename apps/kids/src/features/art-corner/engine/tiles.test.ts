import { expect, it } from 'vitest';

import { TILE_COUNT, tileArea, tilesTouching } from './tiles';

it('finds the parts of the paper a mark touches', () => {
  expect(tilesTouching({ x: 10, y: 10, width: 20, height: 20 })).toEqual([0]);
  expect(tilesTouching({ x: 340, y: 340, width: 20, height: 20 })).toEqual([0, 1, 4, 5]);
  expect(tilesTouching({ x: 350, y: 0, width: 350, height: 350 })).toEqual([1]);
  expect(tilesTouching({ x: 0, y: 0, width: 1400, height: 1400 })).toHaveLength(TILE_COUNT);
  expect(tileArea(15)).toEqual({ x: 1050, y: 1050, width: 350, height: 350 });
});
