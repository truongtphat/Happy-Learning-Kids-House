import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { isSourceImage } from '../src/plan';
import { type ImageEntry, processImage } from '../src/process-image';

const USAGE =
  'Usage: pnpm --filter @dreamylearn/image-pipeline images <inDir> <outDir> [--cover-watermark]';

function resolveArgument(argument: string): string {
  return resolve(process.env.INIT_CWD ?? process.cwd(), argument);
}

async function isFolder(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const coverWatermark = args.includes('--cover-watermark');
  const [inArgument, outArgument] = args.filter((arg) => !arg.startsWith('--'));
  if (!inArgument || !outArgument) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  const inDir = resolveArgument(inArgument);
  const outDir = resolveArgument(outArgument);
  if (!(await isFolder(inDir))) {
    console.error(`Folder not found: ${inArgument}`);
    process.exitCode = 1;
    return;
  }

  await mkdir(outDir, { recursive: true });
  const sourceFileNames = (await readdir(inDir)).filter(isSourceImage).sort();
  const entries: ImageEntry[] = [];
  for (const sourceFileName of sourceFileNames) {
    entries.push(
      await processImage(join(inDir, sourceFileName), sourceFileName, outDir, { coverWatermark }),
    );
  }

  await writeFile(join(outDir, 'images.json'), `${JSON.stringify({ images: entries }, null, 2)}\n`);
  console.log(`Processed ${entries.length} images → ${outDir}`);
}

await main();
