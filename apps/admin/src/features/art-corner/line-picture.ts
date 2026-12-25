import { cleanLines, PAPER_SIZE, placeOnPaper } from './clean-lines';

const MAX_FILE_BYTES = 12 * 1024 * 1024;
/** The limit of the server, so that a device can keep every picture. */
const MAX_PICTURE_BYTES = 100 * 1024;
const QUALITIES = [0.9, 0.75];

export const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function createPaper(): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAPER_SIZE;
  canvas.height = PAPER_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No canvas');
  return { canvas, context };
}

/** The picture on white paper, or undefined when the file cannot be used. */
export async function readScan(file: File): Promise<ImageData | undefined> {
  if (!PICTURE_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES) return undefined;
  try {
    const picture = await createImageBitmap(file);
    const { context } = createPaper();
    const { x, y, width, height } = placeOnPaper(picture.width, picture.height);
    context.fillStyle = '#fff';
    context.fillRect(0, 0, PAPER_SIZE, PAPER_SIZE);
    context.drawImage(picture, x, y, width, height);
    picture.close();
    return context.getImageData(0, 0, PAPER_SIZE, PAPER_SIZE);
  } catch {
    return undefined;
  }
}

export function toLines(scan: ImageData, limit: number): ImageData {
  return new ImageData(cleanLines(scan.data, limit), scan.width, scan.height);
}

/** Undefined when the picture has too much detail for the size limit. */
export async function encodeLines(lines: ImageData): Promise<Blob | undefined> {
  const { canvas, context } = createPaper();
  context.putImageData(lines, 0, 0);
  for (const quality of QUALITIES) {
    const file = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    );
    if (file && file.size <= MAX_PICTURE_BYTES) return file;
  }
  return undefined;
}
