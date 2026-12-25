/** Points on each side of the paper. */
export const PAPER_SIZE = 1400;
export const PAPER_COLOR = '#fffefb';

export type Area = { x: number; y: number; width: number; height: number };

/** Kept in whole points and inside the paper; `null` when nothing is left of it. */
export function insidePaper(left: number, top: number, right: number, bottom: number): Area | null {
  const x = Math.max(0, Math.floor(left));
  const y = Math.max(0, Math.floor(top));
  const width = Math.min(PAPER_SIZE, Math.ceil(right)) - x;
  const height = Math.min(PAPER_SIZE, Math.ceil(bottom)) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

export function joinAreas(first: Area | null, second: Area | null): Area | null {
  if (!first || !second) return first ?? second;
  const x = Math.min(first.x, second.x);
  const y = Math.min(first.y, second.y);
  return {
    x,
    y,
    width: Math.max(first.x + first.width, second.x + second.width) - x,
    height: Math.max(first.y + first.height, second.y + second.height) - y,
  };
}

export function createCanvas(width: number, height = width): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This device cannot draw on a canvas');
  return context;
}

/** iPads keep the memory of a canvas until it has no size. */
export function freeCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

export function toImage(canvas: HTMLCanvasElement): Promise<Blob | null> {
  // Browsers that cannot write WebP (iPads) make a PNG instead.
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
}
