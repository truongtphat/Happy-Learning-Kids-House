import { type Area, contextOf, createCanvas, insidePaper, joinAreas } from './paper';
import type { PathPoint } from './stroke-path';

const GRAIN_SIZE = 300;
// Any number works, but it must stay: a drawing continued tomorrow needs the same paper.
const GRAIN_SEED = 20261223;
const ERASER_STRENGTH = 0.5;

export type Crayon = { color: string; size: number; erasing: boolean };

export interface CrayonTip {
  /** Presses the crayon on the paper at each point, and says which part changed. */
  stamp(points: readonly PathPoint[], crayon: Crayon): Area | null;
}

export function createCrayonTip(
  paint: CanvasRenderingContext2D,
  wetCanvas: HTMLCanvasElement,
): CrayonTip {
  const wet = contextOf(wetCanvas);
  const grain = wet.createPattern(drawGrain(), 'repeat')!;
  let tip = createCanvas(1);
  let tipKey = '';

  const tipFor = (crayon: Crayon): HTMLCanvasElement => {
    const key = `${crayon.erasing}${crayon.color}${crayon.size}`;
    if (key !== tipKey) {
      tip = drawTip(crayon);
      tipKey = key;
    }
    return tip;
  };

  return {
    stamp(points, crayon) {
      const touched = pressTip(wet, tipFor(crayon), points, crayon);
      if (!touched) return null;
      const { x, y, width, height } = touched;
      if (!crayon.erasing) keepHillsOnly(wet, grain, touched);
      paint.globalCompositeOperation = crayon.erasing ? 'destination-out' : 'source-over';
      paint.drawImage(wetCanvas, x, y, width, height, x, y, width, height);
      wet.clearRect(x, y, width, height);
      return touched;
    },
  };
}

function pressTip(
  wet: CanvasRenderingContext2D,
  tip: HTMLCanvasElement,
  points: readonly PathPoint[],
  { size, erasing }: Crayon,
): Area | null {
  // A hand is never perfectly still. An eraser shows no shake.
  const shake = erasing ? 0 : size * 0.05;
  let touched: Area | null = null;
  wet.globalCompositeOperation = 'source-over';
  for (const { x, y, pressure } of points) {
    const width = tip.width * (0.72 + pressure * 0.5);
    const left = x + (Math.random() - 0.5) * shake - width / 2;
    const top = y + (Math.random() - 0.5) * shake - width / 2;
    wet.globalAlpha = erasing ? ERASER_STRENGTH : 0.13 + pressure * 0.17;
    wet.drawImage(tip, left, top, width, width);
    touched = joinAreas(touched, insidePaper(left - 2, top - 2, left + width + 2, top + width + 2));
  }
  wet.globalAlpha = 1;
  return touched;
}

/** Paper has little hills: wax sticks to them first and fills the dips only when going over again. */
function keepHillsOnly(
  wet: CanvasRenderingContext2D,
  grain: CanvasPattern,
  { x, y, width, height }: Area,
): void {
  wet.save();
  wet.beginPath();
  wet.rect(x, y, width, height);
  wet.clip();
  wet.globalCompositeOperation = 'destination-in';
  wet.fillStyle = grain;
  wet.fillRect(x, y, width, height);
  wet.restore();
}

function drawTip({ color, size, erasing }: Crayon): HTMLCanvasElement {
  const radius = size / 2;
  const canvas = createCanvas(Math.ceil(size) + 4);
  const context = contextOf(canvas);
  const middle = canvas.width / 2;
  const ink = erasing ? '#000000' : color;
  const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, radius);
  gradient.addColorStop(0, ink);
  gradient.addColorStop(0.72, erasing ? ink : `${ink}e0`);
  gradient.addColorStop(1, `${ink}00`);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(middle, middle, radius, 0, 2 * Math.PI);
  context.fill();
  return canvas;
}

function drawGrain(): HTMLCanvasElement {
  const random = createRandom(GRAIN_SEED);
  const noise = Float32Array.from({ length: GRAIN_SIZE ** 2 }, random);
  const fine = average(noise, 1);
  const coarse = average(noise, 3);
  const canvas = createCanvas(GRAIN_SIZE);
  const context = contextOf(canvas);
  const image = context.createImageData(GRAIN_SIZE, GRAIN_SIZE);
  for (let index = 0; index < noise.length; index += 1) {
    const height = 0.5 + (fine[index]! - 0.5) * 2.1 + (coarse[index]! - 0.5) * 3.2;
    image.data[index * 4 + 3] = 255 * Math.min(1, Math.max(0.07, (height - 0.2) * 1.5));
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** Each point becomes the average of its neighbors; the edges continue on the other side. */
function average(source: Float32Array, radius: number): Float32Array {
  const wrap = (value: number): number => (value + GRAIN_SIZE) % GRAIN_SIZE;
  return source.map((_, index) => {
    const x = index % GRAIN_SIZE;
    const y = Math.floor(index / GRAIN_SIZE);
    let sum = 0;
    for (let down = -radius; down <= radius; down += 1) {
      for (let right = -radius; right <= radius; right += 1) {
        sum += source[wrap(y + down) * GRAIN_SIZE + wrap(x + right)]!;
      }
    }
    return sum / (2 * radius + 1) ** 2;
  });
}

/** Mulberry32: the same numbers from the same seed on every device. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
