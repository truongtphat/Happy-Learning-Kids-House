export const IMAGE_WIDTHS = [480, 960, 1600] as const;
export const IMAGE_FORMATS = ['avif', 'webp'] as const;
export type ImageFormat = (typeof IMAGE_FORMATS)[number];
export type PlannedOutput = { width: number; format: ImageFormat; fileName: string };

const SOURCE_EXTENSION = /\.(png|jpe?g)$/i;

export function isSourceImage(fileName: string): boolean {
  return SOURCE_EXTENSION.test(fileName);
}

/** "World Map_v2.PNG" → "world-map-v2" */
export function toAssetName(fileName: string): string {
  const name = fileName
    .replace(SOURCE_EXTENSION, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!name) throw new Error(`Cannot make an asset name from "${fileName}"`);
  return name;
}

const LARGEST_WIDTH = Math.max(...IMAGE_WIDTHS);

/** Never upscale: a source narrower than the largest size gets the smaller sizes plus its own width. */
export function planWidths(sourceWidth: number): number[] {
  if (sourceWidth > LARGEST_WIDTH) return [...IMAGE_WIDTHS];
  return [...IMAGE_WIDTHS.filter((width) => width < sourceWidth), sourceWidth];
}

export function planOutputs(assetName: string, sourceWidth: number): PlannedOutput[] {
  return planWidths(sourceWidth).flatMap((width) =>
    IMAGE_FORMATS.map((format) => ({ width, format, fileName: `${assetName}-${width}.${format}` })),
  );
}
