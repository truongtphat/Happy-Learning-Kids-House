---
category: delivery
title: "M1-05 Image pipeline"
status: in-progress
updated: 2026-12-16
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/overview.md
id: M1-05
milestone: M1
feature: M1-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [packages/image-pipeline/]
---

# M1-05 Image pipeline

## Goal
A Node command that turns source PNG/JPG art into responsive AVIF + WebP files, a tiny blurred placeholder, and an `images.json` manifest, with all metadata (EXIF, GPS) stripped. Budget: "Images: AVIF/WebP, responsive sizes, blurred placeholder first" (`docs/04-architecture/overview.md`).

## Files
| File | Purpose |
|---|---|
| `packages/image-pipeline/package.json` | Package config |
| `packages/image-pipeline/tsconfig.json` | Extends the base config |
| `packages/image-pipeline/vitest.config.ts` | Node test config |
| `packages/image-pipeline/src/plan.ts` | Pure: asset names and output sizes |
| `packages/image-pipeline/src/process-image.ts` | sharp: one source → files + manifest entry |
| `packages/image-pipeline/scripts/images.ts` | CLI: `images <inDir> <outDir>` (in `scripts/`, where the lint config allows `console`) |
| `packages/image-pipeline/src/plan.test.ts` | Unit tests |
| `packages/image-pipeline/src/process-image.test.ts` | Integration tests with a generated image |

## Steps
1. **`package.json`**
```json
{
  "name": "@dreamylearn/image-pipeline",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "images": "tsx scripts/images.ts",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```
Then `pnpm --filter @dreamylearn/image-pipeline add sharp` and `pnpm --filter @dreamylearn/image-pipeline add -D tsx typescript vitest @types/node`.
If `pnpm install` says "Ignored build scripts: sharp", that is fine (sharp ships prebuilt binaries); only report it if the tests can't load sharp.

2. **`tsconfig.json`**: `{ "extends": "../../tsconfig.base.json", "compilerOptions": { "types": ["node", "vitest/globals"] }, "include": ["src", "scripts", "vitest.config.ts"] }`
   **`vitest.config.ts`**: `defineConfig({ test: { environment: 'node', globals: true, testTimeout: 30000 } })` (from `vitest/config`).

3. **`src/plan.ts`**
```ts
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

const LARGEST_WIDTH = IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1];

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
```
   Examples: `planWidths(2000)` → `[480, 960, 1600]`; `planWidths(1600)` → `[480, 960, 1600]`; `planWidths(1000)` → `[480, 960, 1000]`; `planWidths(960)` → `[480, 960]`; `planWidths(300)` → `[300]`.

4. **`src/process-image.ts`**
```ts
import { join } from 'node:path';
import sharp from 'sharp';

import { type ImageFormat, planOutputs, toAssetName } from './plan';

export type ImageSource = { format: ImageFormat; width: number; file: string };
export type ImageEntry = { name: string; width: number; height: number; sources: ImageSource[]; placeholder: string };

const PLACEHOLDER_WIDTH = 16;

export async function processImage(sourcePath: string, sourceFileName: string, outDir: string): Promise<ImageEntry> {
  // .rotate() applies the EXIF orientation; sharp drops all metadata unless asked to keep it.
  const { width = 0, height = 0 } = await sharp(sourcePath).rotate().metadata();
  const name = toAssetName(sourceFileName);
  const sources: ImageSource[] = [];
  for (const output of planOutputs(name, width)) {
    const resized = sharp(sourcePath).rotate().resize({ width: output.width, withoutEnlargement: true });
    const encoded = output.format === 'avif' ? resized.avif({ quality: 50 }) : resized.webp({ quality: 75 });
    await encoded.toFile(join(outDir, output.fileName));
    sources.push({ format: output.format, width: output.width, file: output.fileName });
  }
  const placeholderBytes = await sharp(sourcePath).rotate().resize({ width: PLACEHOLDER_WIDTH }).blur().webp({ quality: 40 }).toBuffer();
  return { name, width, height, sources, placeholder: `data:image/webp;base64,${placeholderBytes.toString('base64')}` };
}
```

5. **`scripts/images.ts`** (imports from `../src/plan` and `../src/process-image`): read `process.argv[2]` (inDir) and `[3]` (outDir). Missing args → `console.error('Usage: pnpm --filter @dreamylearn/image-pipeline images <inDir> <outDir>')`, `process.exitCode = 1`. inDir doesn't exist → same pattern with `Folder not found: <inDir>`. Otherwise `mkdir(outDir, { recursive: true })`, process every `isSourceImage` file in inDir (not recursive, sorted by name), write `join(outDir, 'images.json')` as `JSON.stringify({ images: entries }, null, 2) + '\n'`, print `Processed N images → <outDir>`. Paths from the user are resolved with `path.resolve(process.cwd(), arg)`; use `process.env.INIT_CWD ?? process.cwd()` as the base so paths work when run through `pnpm --filter`.

## Tests to write (don't run; gate M1-TA runs them)
`src/plan.test.ts` (`describe('plan')`):
| Test name | Asserts |
|---|---|
| `makes kebab-case asset names` | `toAssetName('World Map_v2.PNG')` → `world-map-v2` |
| `rejects names with no letters or digits` | `toAssetName('__.png')` throws |
| `recognises source images` | `isSourceImage('a.png')`, `'b.JPG'`, `'c.jpeg'` true; `'d.gif'`, `'e.webp'` false |
| `never upscales` | the five `planWidths` examples from step 3 |
| `plans both formats per width` | `planOutputs('map', 2000)` has 6 entries; first is `{ width: 480, format: 'avif', fileName: 'map-480.avif' }` |

`src/process-image.test.ts` (`describe('processImage')`): in `beforeAll`, make a temp dir with `mkdtemp(join(tmpdir(), 'dl-images-'))` and create `source.png` 2000×1000 with `sharp({ create: { width: 2000, height: 1000, channels: 3, background: '#7fa6c4' } }).withExif({ IFD0: { Copyright: 'test-secret' } }).png().toFile(...)`; remove the dir in `afterAll` (`rm(dir, { recursive: true, force: true })`).
| Test name | Asserts |
|---|---|
| `writes every planned file` | entry `sources` has 6 items and each `file` exists in the out dir |
| `resizes to the planned widths` | `sharp(<out>/source-960.webp).metadata()` → width 960, format `webp`; the 1600 avif has format `heif` (sharp reports AVIF as `heif`) |
| `keeps the source size in the entry` | entry `width` 2000, `height` 1000, `name` `source` |
| `strips metadata` | `metadata()` of `source-480.webp` has `exif` undefined |
| `adds a tiny blurred placeholder` | `placeholder` starts with `data:image/webp;base64,` and is < 1000 characters |

## Static checks (all must pass)
- `pnpm install` → exit 0
- `pnpm --filter @dreamylearn/image-pipeline typecheck` → exit 0
- `pnpm --filter @dreamylearn/image-pipeline images` → prints the usage line, exit code 1 (expected)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Running it on real art (none yet), wiring it into apps or CI, audio.

## Report (filled in by the sub-agent)
- **Summary:** Built the `@dreamylearn/image-pipeline` package: pure planning (`plan.ts`), sharp-based processing (`process-image.ts`) and the `images` CLI. Tests written, not run (gate M1-TA runs them).
- **Files changed:** `packages/image-pipeline/` (package.json, tsconfig.json, vitest.config.ts, src/plan.ts, src/plan.test.ts, src/process-image.ts, src/process-image.test.ts, scripts/images.ts), `pnpm-lock.yaml`, this card.
- **Static checks + results:**
  - `pnpm install` → pass (sharp, tsx, typescript, vitest, @types/node added via pnpm add)
  - `pnpm --filter @dreamylearn/image-pipeline typecheck` → pass
  - `pnpm --filter @dreamylearn/image-pipeline images` → usage line, exit 1 (expected)
  - `pnpm lint` → pass
  - `pnpm format:check` → pass
- **Deviations from the card:** `plan.ts` uses `Math.max(...IMAGE_WIDTHS)` instead of `IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]`, because `noUncheckedIndexedAccess` makes the indexed form `number | undefined`. Same value.
- **Notes for the next agent:** `pnpm install` reports ignored build scripts for lefthook and esbuild; sharp is not listed, so its prebuilt binary should be in use. Tests have not been run.
