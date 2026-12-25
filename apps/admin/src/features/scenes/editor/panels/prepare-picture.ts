import { removeWhite } from './remove-white';

export type PictureUse = 'background' | 'friend';
export type Prepared = { ok: true; file: Blob } | { ok: false; errorKey: string };

export const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const QUALITIES = [0.85, 0.75, 0.65];
const WEBP = 'image/webp';

/** All pictures of a scene together may have 200 KB, so each one has its share. */
const LIMITS: Record<PictureUse, { width: number; height: number; bytes: number }> = {
  background: { width: 1600, height: 1600, bytes: 120 * 1024 },
  friend: { width: 512, height: 512, bytes: 25 * 1024 },
};

/** Smaller pictures stay as they are. */
export function fitSize(use: PictureUse, width: number, height: number) {
  const scale = Math.min(1, LIMITS[use].width / width, LIMITS[use].height / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Tries lower qualities until the file is small enough. */
export async function encodeWithin(
  use: PictureUse,
  encode: (quality: number) => Promise<Blob | null>,
): Promise<Prepared> {
  for (const quality of QUALITIES) {
    const file = await encode(quality);
    // Safari quietly writes PNG instead.
    if (file?.type !== WEBP) return { ok: false, errorKey: 'scenes.errors.cannotPrepare' };
    if (file.size <= LIMITS[use].bytes) return { ok: true, file };
  }
  return { ok: false, errorKey: 'scenes.errors.tooDetailed' };
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No canvas');
  return { canvas, context };
}

/** The picture in the size it is needed, or undefined when the file cannot be used. */
export async function readPicture(file: File, use: PictureUse): Promise<ImageData | undefined> {
  if (!PICTURE_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES) return undefined;
  try {
    const picture = await createImageBitmap(file);
    const { width, height } = fitSize(use, picture.width, picture.height);
    const { context } = createCanvas(width, height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(picture, 0, 0, width, height);
    picture.close();
    return context.getImageData(0, 0, width, height);
  } catch {
    return undefined;
  }
}

export function preparePicture(
  picture: ImageData,
  use: PictureUse,
  withoutWhite: boolean,
): Promise<Prepared> {
  const { width, height } = picture;
  const { canvas, context } = createCanvas(width, height);
  const pixels = withoutWhite
    ? new ImageData(removeWhite(picture.data, width, height), width, height)
    : picture;
  context.putImageData(pixels, 0, 0);
  return encodeWithin(
    use,
    (quality) => new Promise((resolve) => canvas.toBlob(resolve, WEBP, quality)),
  );
}
