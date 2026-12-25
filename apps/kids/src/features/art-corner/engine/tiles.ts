import { type Area, PAPER_SIZE } from './paper';

const TILES_PER_SIDE = 4;

export const TILE_SIZE = PAPER_SIZE / TILES_PER_SIDE;
export const TILE_COUNT = TILES_PER_SIDE ** 2;

/** Which of the 16 parts of the paper, row by row from the top left. */
export type TileIndex = number;

export function tileArea(index: TileIndex): Area {
  return {
    x: (index % TILES_PER_SIDE) * TILE_SIZE,
    y: Math.floor(index / TILES_PER_SIDE) * TILE_SIZE,
    width: TILE_SIZE,
    height: TILE_SIZE,
  };
}

export function tilesTouching(area: Area): TileIndex[] {
  return Array.from({ length: TILE_COUNT }, (_, index) => index).filter((index) => {
    const tile = tileArea(index);
    return (
      area.x < tile.x + tile.width &&
      area.x + area.width > tile.x &&
      area.y < tile.y + tile.height &&
      area.y + area.height > tile.y
    );
  });
}
