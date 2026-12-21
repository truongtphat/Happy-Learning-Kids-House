import { readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join, parse } from 'node:path';

import { toArtWebp } from '../src/art-image';
import { buildPrompt } from '../src/art-prompts';
import { ART_DIR, artExists, loadPrompts, logPrompt, resolveFromCwd } from './art-shared';

const SOURCE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);
const USAGE =
  'Usage: pnpm --filter @dreamylearn/content convert-art <folder> [--force] [--out=<folder>] [--no-watermark-cover]';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const folderArgument = args.find((arg) => !arg.startsWith('--'));
  if (!folderArgument) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const outArgument = args.find((arg) => arg.startsWith('--out='))?.split('=')[1];
  const targetDir = outArgument ? resolveFromCwd(outArgument) : ART_DIR;
  const force = args.includes('--force');
  const coverWatermark = !args.includes('--no-watermark-cover');
  const prompts = loadPrompts();
  const sourceDir = resolveFromCwd(folderArgument);
  await mkdir(targetDir, { recursive: true });

  for (const fileName of readdirSync(sourceDir).sort()) {
    if (!SOURCE_EXTENSIONS.has(extname(fileName).toLowerCase())) continue;
    const slug = parse(fileName).name.toLowerCase();
    if (!force && artExists(slug, targetDir)) {
      console.log(`skip ${slug} (already exists, use --force to replace)`);
      continue;
    }
    const picture = await toArtWebp(readFileSync(join(sourceDir, fileName)), { coverWatermark });
    await writeFile(join(targetDir, `${slug}.webp`), picture);
    if (targetDir === ART_DIR) {
      const prompt = prompts.subjects[slug] ? buildPrompt(prompts, slug) : '(made by hand)';
      await logPrompt('gemini-web-manual', slug, prompt, null);
    }
    console.log(`saved ${join(targetDir, `${slug}.webp`)}`);
  }
}

await main();
