import { contextOf, createCanvas, freeCanvas, PAPER_COLOR, toImage } from './paper';

const THUMBNAIL_SIZE = 360;

/** The whole paper, small. The gallery shows it without reading any paint. */
export async function drawThumbnail(
  paint: HTMLCanvasElement,
  lines: HTMLImageElement | null,
): Promise<Blob> {
  const small = createCanvas(THUMBNAIL_SIZE);
  const context = contextOf(small);
  context.fillStyle = PAPER_COLOR;
  context.fillRect(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  context.drawImage(paint, 0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  // A picture that is still loading has no size and cannot be drawn.
  if (lines?.naturalWidth) context.drawImage(lines, 0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  const image = await toImage(small);
  freeCanvas(small);
  if (!image) throw new Error('This device cannot make a small picture');
  return image;
}
