import { describe, expect, it } from 'vitest';

import { findBackpack, findScarf, grayLayer, type Outline, type Pixels } from './nunu-layers';

const WIDTH = 60;
const HEIGHT = 300;
const FUR = [196, 132, 78] as const;
const MUSTARD = [223, 174, 74] as const;
const BLUE = [109, 148, 171] as const;

type Box = { left: number; top: number; width: number; height: number };
const BIRD: Box = { left: 20, top: 5, width: 20, height: 20 };
const SCARF: Box = { left: 10, top: 200, width: 40, height: 20 };
const BACKPACK: Box = { left: 0, top: 240, width: 20, height: 40 };
const OUTLINE: Outline = [[8, 198, 52, 198, 52, 222, 8, 222]];

function fill(pose: Pixels, box: Box, color: readonly number[]): void {
  for (let y = box.top; y < box.top + box.height; y += 1) {
    for (let x = box.left; x < box.left + box.width; x += 1) {
      pose.data.set([...color, 255], (y * WIDTH + x) * 4);
    }
  }
}

function drawPose(): Pixels {
  const pose = { data: new Uint8ClampedArray(WIDTH * HEIGHT * 4), width: WIDTH, height: HEIGHT };
  fill(pose, { left: 0, top: 30, width: WIDTH, height: HEIGHT - 30 }, FUR);
  fill(pose, BIRD, BLUE);
  fill(pose, SCARF, MUSTARD);
  fill(pose, BACKPACK, BLUE);
  return pose;
}

const at = (mask: Uint8Array, x: number, y: number) => mask[y * WIDTH + x];

describe('findBackpack', () => {
  it('finds the blue backpack, not the fur or the blue bird', () => {
    const mask = findBackpack(drawPose());
    expect(at(mask, 10, 260)).toBe(1);
    expect(at(mask, 40, 260)).toBe(0);
    expect(at(mask, 30, 15)).toBe(0);
  });
});

describe('findScarf', () => {
  it('finds the mustard scarf, not the fur', () => {
    const mask = findScarf(drawPose(), OUTLINE);
    expect(at(mask, 30, 210)).toBe(1);
    expect(at(mask, 30, 190)).toBe(0);
    expect(at(mask, 30, 230)).toBe(0);
  });

  it('fills small holes and ignores everything outside the outline', () => {
    const pose = drawPose();
    fill(pose, { left: 28, top: 208, width: 3, height: 3 }, FUR);
    fill(pose, { left: 40, top: 100, width: 12, height: 12 }, MUSTARD);
    const mask = findScarf(pose, OUTLINE);
    expect(at(mask, 29, 209)).toBe(1);
    expect(at(mask, 45, 105)).toBe(0);
  });
});

describe('grayLayer', () => {
  it('keeps the size, is gray and see-through around the part', () => {
    const pose = drawPose();
    const layer = grayLayer(pose, findScarf(pose, OUTLINE));
    expect([layer.width, layer.height]).toEqual([WIDTH, HEIGHT]);
    const pixel = (x: number, y: number) => [
      ...layer.data.slice((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 4),
    ];
    expect(pixel(30, 210)).toEqual([225, 225, 225, 255]);
    expect(pixel(30, 150)[3]).toBe(0);
  });
});
