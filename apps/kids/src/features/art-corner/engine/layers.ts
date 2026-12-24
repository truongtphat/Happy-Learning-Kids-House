import { type Area, contextOf, createCanvas, freeCanvas, PAPER_SIZE, toImage } from './paper';
import { tileArea, type TileIndex } from './tiles';

export interface Layers {
  paint: CanvasRenderingContext2D;
  wet: HTMLCanvasElement;
  /** Keeps a copy of the whole paper at the start of a stroke. */
  remember(): void;
  /** Puts that copy back. */
  restore(): void;
  /** A part of that copy. */
  cutFromBefore(area: Area): HTMLCanvasElement;
  cutFromPaint(area: Area): HTMLCanvasElement;
  putBack(area: Area, picture: HTMLCanvasElement): void;
  readTile(index: TileIndex): Promise<Blob | null>;
  load(tiles: readonly (Blob | null)[]): Promise<void>;
  free(): void;
}

/** The pictures behind the paper: the paint, the paint before the stroke, and the wet stamps. */
export function createLayers(paintCanvas: HTMLCanvasElement): Layers {
  paintCanvas.width = PAPER_SIZE;
  paintCanvas.height = PAPER_SIZE;
  const paint = contextOf(paintCanvas);
  const beforeCanvas = createCanvas(PAPER_SIZE);
  const before = contextOf(beforeCanvas);
  const wet = createCanvas(PAPER_SIZE);

  const copyAll = (from: HTMLCanvasElement, to: CanvasRenderingContext2D): void => {
    to.globalCompositeOperation = 'source-over';
    to.clearRect(0, 0, PAPER_SIZE, PAPER_SIZE);
    to.drawImage(from, 0, 0);
  };

  return {
    paint,
    wet,
    remember: () => copyAll(paintCanvas, before),
    restore: () => copyAll(beforeCanvas, paint),
    cutFromBefore: (area) => cut(beforeCanvas, area),
    cutFromPaint: (area) => cut(paintCanvas, area),
    putBack({ x, y, width, height }, picture) {
      paint.globalCompositeOperation = 'source-over';
      paint.clearRect(x, y, width, height);
      paint.drawImage(picture, x, y);
    },
    async readTile(index) {
      const tile = cut(paintCanvas, tileArea(index), { willReadFrequently: true });
      try {
        return isEmpty(tile) ? null : await toImage(tile);
      } finally {
        freeCanvas(tile);
      }
    },
    async load(tiles) {
      const pictures = await Promise.all(tiles.map((tile) => tile && createImageBitmap(tile)));
      paint.globalCompositeOperation = 'source-over';
      paint.clearRect(0, 0, PAPER_SIZE, PAPER_SIZE);
      pictures.forEach((picture, index) => {
        if (!picture) return;
        const { x, y } = tileArea(index);
        paint.drawImage(picture, x, y);
        picture.close();
      });
    },
    free: () => [paintCanvas, beforeCanvas, wet].forEach(freeCanvas),
  };
}

function cut(
  from: HTMLCanvasElement,
  { x, y, width, height }: Area,
  settings?: CanvasRenderingContext2DSettings,
): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d', settings)!;
  context.drawImage(from, x, y, width, height, 0, 0, width, height);
  return canvas;
}

function isEmpty(canvas: HTMLCanvasElement): boolean {
  const { data } = contextOf(canvas).getImageData(0, 0, canvas.width, canvas.height);
  return new Uint32Array(data.buffer).every((point) => point === 0);
}
