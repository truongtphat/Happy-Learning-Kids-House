import sharp from 'sharp';

export type Box = { left: number; top: number; width: number; height: number };

const WATERMARK_SHARE = 0.12;

export function watermarkBox(width: number, height: number): Box {
  const size = Math.round(Math.min(width, height) * WATERMARK_SHARE);
  return { left: width - size, top: height - size, width: size, height: size };
}

export async function coverWatermark(source: string | Buffer): Promise<Buffer> {
  const { width = 0, height = 0 } = await sharp(source).metadata();
  const box = watermarkBox(width, height);
  const patch = await sharp(source)
    .extract({ left: box.left - box.width, top: box.top, width: box.width, height: box.height })
    .flop()
    .toBuffer();
  return sharp(source)
    .composite([{ input: patch, left: box.left, top: box.top }])
    .png()
    .toBuffer();
}
