import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type ImageEntry, processImage } from './process-image';

describe('processImage', () => {
  let dir: string;
  let outDir: string;
  let entry: ImageEntry;

  beforeAll(async () => {
    // sharp's cache keeps files open, and Windows can't delete open files.
    sharp.cache(false);
    dir = await mkdtemp(join(tmpdir(), 'dl-images-'));
    outDir = join(dir, 'out');
    const sourcePath = join(dir, 'source.png');
    await sharp({
      create: { width: 2000, height: 1000, channels: 3, background: '#7fa6c4' },
    })
      .withExif({ IFD0: { Copyright: 'test-secret' } })
      .png()
      .toFile(sourcePath);
    entry = await processImage(sourcePath, 'source.png', outDir);
  });

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true, maxRetries: 5 });
  });

  it('writes every planned file', async () => {
    expect(entry.sources).toHaveLength(6);
    for (const source of entry.sources) {
      await expect(stat(join(outDir, source.file))).resolves.toBeDefined();
    }
  });

  it('resizes to the planned widths', async () => {
    const webp = await sharp(join(outDir, 'source-960.webp')).metadata();
    expect(webp.width).toBe(960);
    expect(webp.format).toBe('webp');

    // sharp reports AVIF as "heif"
    const avif = await sharp(join(outDir, 'source-1600.avif')).metadata();
    expect(avif.format).toBe('heif');
  });

  it('keeps the source size in the entry', () => {
    expect(entry.width).toBe(2000);
    expect(entry.height).toBe(1000);
    expect(entry.name).toBe('source');
  });

  it('strips metadata', async () => {
    const metadata = await sharp(join(outDir, 'source-480.webp')).metadata();
    expect(metadata.exif).toBeUndefined();
  });

  it('adds a tiny blurred placeholder', () => {
    expect(entry.placeholder.startsWith('data:image/webp;base64,')).toBe(true);
    expect(entry.placeholder.length).toBeLessThan(1000);
  });
});
