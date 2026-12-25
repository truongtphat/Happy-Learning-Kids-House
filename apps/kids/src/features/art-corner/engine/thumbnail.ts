import { contextOf, createCanvas, freeCanvas, PAPER_COLOR, toImage } from './paper';

const THUMBNAIL_SIZE = 360;
const SMALL: ImageBitmapOptions = {
  resizeWidth: THUMBNAIL_SIZE,
  resizeHeight: THUMBNAIL_SIZE,
  resizeQuality: 'high',
};

/** The whole paper, small. The gallery shows it without reading any paint. */
export async function drawThumbnail(paint: HTMLCanvasElement, lines: Blob | null): Promise<Blob> {
  // Unpacked and made small in the background: here it would stop the crayon for a moment.
  const printed = lines && (await createImageBitmap(lines, SMALL));
  const small = createCanvas(THUMBNAIL_SIZE);
  const context = contextOf(small);
  context.fillStyle = PAPER_COLOR;
  context.fillRect(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  context.drawImage(paint, 0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  if (printed) context.drawImage(printed, 0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  printed?.close();
  const image = await toImage(small);
  freeCanvas(small);
  if (!image) throw new Error('This device cannot make a small picture');
  return image;
}
