---
category: delivery
title: "M2-23 World map and island art in the app"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/mascot-nunu.md
id: M2-23
milestone: M2
feature: M2-FB
type: build
wave: 1
depends_on: []
model: haiku
owns: [packages/image-pipeline/src/cover-watermark.ts, packages/image-pipeline/src/cover-watermark.test.ts, packages/image-pipeline/src/process-image.ts, packages/image-pipeline/scripts/images.ts, apps/kids/public/art/, apps/kids/src/shared/ui/ArtImage.tsx, apps/kids/src/shared/ui/ArtImage.test.tsx, apps/kids/src/shared/ui/art.ts, apps/kids/vite.config.ts]
---

# M2-23 World map and island art in the app

## Goal
Turn the approved M1-03 masters (`docs/02-brand/assets/world-map-v1.png`, `island-<subject>-v1.png`) into small responsive AVIF/WebP files in `apps/kids/public/art/`, with the image tool's sparkle watermark in the bottom-right corner covered. Add an `ArtImage` component the map and island screens will use (M2-06, M2-07), and cache the art for offline use. The masters stay unchanged.

## Files
| File | Purpose |
|---|---|
| `packages/image-pipeline/src/cover-watermark.ts` + `.test.ts` | Cover the bottom-right corner with a mirrored patch |
| `packages/image-pipeline/src/process-image.ts` | Optional `coverWatermark` step |
| `packages/image-pipeline/scripts/images.ts` | `--cover-watermark` flag |
| `apps/kids/public/art/` | Generated files (committed) |
| `apps/kids/src/shared/ui/art.ts` | Art names and sizes |
| `apps/kids/src/shared/ui/ArtImage.tsx` + `.test.tsx` | `<picture>` with AVIF + WebP `srcset` |
| `apps/kids/vite.config.ts` | Offline caching for `/art/` |

## Steps
1. **`cover-watermark.ts`**: the sparkle sits inside the bottom-right square whose side is 9% of the shorter image side. Copy the same-size patch just **left** of that square, mirror it horizontally (so its edge matches the pixels next to it) and paste it over the square.
```ts
import sharp from 'sharp';

export type Box = { left: number; top: number; width: number; height: number };

const WATERMARK_SHARE = 0.09;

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
  return sharp(source).composite([{ input: patch, left: box.left, top: box.top }]).png().toBuffer();
}
```
2. **`process-image.ts`**: change the signature to `processImage(sourcePath: string, sourceFileName: string, outDir: string, options: { coverWatermark?: boolean } = {})`. At the start: `const input: string | Buffer = options.coverWatermark ? await coverWatermark(sourcePath) : sourcePath;` and use `input` in **every** `sharp(...)` call of the function. Nothing else changes.
3. **`scripts/images.ts`**: accept an optional `--cover-watermark` flag anywhere in the arguments: `const args = process.argv.slice(2); const coverWatermark = args.includes('--cover-watermark'); const [inArgument, outArgument] = args.filter((arg) => !arg.startsWith('--'));`, pass `{ coverWatermark }` to `processImage`, and add ` [--cover-watermark]` to `USAGE`.
4. **Generate the art.** Make a scratch folder **outside the repo** (e.g. `$TEMP/dl-art-in`), copy in the six masters `world-map-v1.png`, `island-language-v1.png`, `island-math-v1.png`, `island-science-v1.png`, `island-logic-v1.png`, `island-stories-v1.png` from `docs/02-brand/assets/`, then run `pnpm --filter @dreamylearn/image-pipeline images <scratch folder> apps/kids/public/art --cover-watermark` from the repo root. Expect `Processed 6 images`: 36 image files (3 widths × 2 formats × 6) plus `images.json`. Delete the scratch folder.
5. **`apps/kids/src/shared/ui/art.ts`**
```ts
import type { IslandId } from '@dreamylearn/lesson-schema';

export type ArtAsset = { name: string; width: number; height: number };

export const ART_WIDTHS = [480, 960, 1600] as const;
export const WORLD_MAP_ART: ArtAsset = { name: 'world-map-v1', width: 2688, height: 1512 };
export const ISLAND_ART: Record<IslandId, ArtAsset> = {
  language: { name: 'island-language-v1', width: 1728, height: 2304 },
  math: { name: 'island-math-v1', width: 1728, height: 2304 },
  science: { name: 'island-science-v1', width: 1728, height: 2304 },
  logic: { name: 'island-logic-v1', width: 1728, height: 2304 },
  stories: { name: 'island-stories-v1', width: 1728, height: 2304 },
};
```
   (`@dreamylearn/lesson-schema` is already a kids dependency; `IslandId` is exported by M2-01. If your worktree doesn't have M2-01 yet, use `type IslandId = 'language' | 'math' | 'science' | 'logic' | 'stories'` locally and report it.)
6. **`ArtImage.tsx`**
```tsx
import { ART_WIDTHS, type ArtAsset } from './art';

export type ArtImageProps = {
  art: ArtAsset;
  alt: string; // '' for decorative art
  sizes: string; // e.g. '(min-width: 768px) 60vw, 100vw'
  className?: string;
  priority?: boolean; // first-screen art loads eagerly
};

function srcSet(name: string, format: 'avif' | 'webp'): string {
  return ART_WIDTHS.map((width) => `/art/${name}-${width}.${format} ${width}w`).join(', ');
}

export function ArtImage({ art, alt, sizes, className = '', priority = false }: ArtImageProps) {
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(art.name, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(art.name, 'webp')} sizes={sizes} />
      <img
        src={`/art/${art.name}-960.webp`}
        alt={alt}
        width={art.width}
        height={art.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={`bg-surface-muted ${className}`}
      />
    </picture>
  );
}
```
7. **`vite.config.ts`**: inside `VitePWA({...})` add:
```ts
workbox: {
  globPatterns: ['**/*.{js,css,html,woff2}'],
  navigateFallbackDenylist: [/^\/art\//, /^\/packs\//],
  runtimeCaching: [
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/art/'),
      handler: 'CacheFirst',
      options: { cacheName: 'dl-art-v1', expiration: { maxEntries: 80 } },
    },
  ],
},
```

## Tests to write (don't run; gates run them)
| Test file | Test name | Asserts |
|---|---|---|
| `cover-watermark.test.ts` | `box is the bottom-right square` | `watermarkBox(2000, 1000)` → `{ left: 1910, top: 910, width: 90, height: 90 }` |
| | `covers a corner mark with the background` | (`sharp.cache(false)` first) make a 400×200 `#7fa6c4` PNG with a white 10×10 square composited at `left: 380, top: 180`; `coverWatermark(buffer)` → `sharp(result).extract({ left: 385, top: 185, width: 1, height: 1 }).raw().toBuffer()` is about `[127, 166, 196]` (each channel within ±3) |
| | `keeps the size` | the result's metadata is still 400×200 |
| `ArtImage.test.tsx` | `offers avif and webp sizes` | render `ArtImage` with `WORLD_MAP_ART`; the avif `source` `srcset` contains `/art/world-map-v1-480.avif 480w` and `/art/world-map-v1-1600.avif 1600w` |
| | `has alt text and a stable size` | `getByRole('img', { name: 'Map' })` has `width="2688"` and `height="1512"` |
| | `is lazy unless priority` | default `loading="lazy"`; `priority` → `loading="eager"` |

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/image-pipeline typecheck` → exit 0
- `pnpm --filter kids typecheck` → exit 0
- `ls apps/kids/public/art | wc -l` → `37`
- Every `apps/kids/public/art/*-1600.webp` is under 400 KB (`find apps/kids/public/art -name "*-1600.webp" -size +400k` → no output); report the total folder size
- Open `apps/kids/public/art/world-map-v1-1600.webp` and `island-math-v1-1600.webp` with your image viewer tool and confirm the bottom-right sparkle is gone; describe what you see in the report
- `pnpm --filter kids build` → exit 0; `dist/sw.js` exists and contains `dl-art-v1`
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Using `ArtImage` in screens (M2-06, M2-07), Nunu pose cutouts (needs new art), changing the masters.

## Report (filled in by the sub-agent)
- **Summary:** Added the `--cover-watermark` step to the image pipeline, generated 36 AVIF/WebP files plus `images.json` from the six M1-03 masters into `apps/kids/public/art/`, added `ArtImage` + `art.ts`, and added `/art/` CacheFirst caching (`dl-art-v1`) to the PWA config. Masters unchanged. Tests written, not run.
- **Files changed:** `packages/image-pipeline/src/cover-watermark.ts` (+ `.test.ts`), `packages/image-pipeline/src/process-image.ts`, `packages/image-pipeline/scripts/images.ts`, `apps/kids/public/art/` (37 files), `apps/kids/src/shared/ui/art.ts`, `apps/kids/src/shared/ui/ArtImage.tsx` (+ `.test.tsx`), `apps/kids/vite.config.ts`.
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/image-pipeline typecheck`: exit 0
  - `pnpm --filter kids typecheck`: exit 0
  - `pnpm --filter @dreamylearn/image-pipeline images <scratch> apps/kids/public/art --cover-watermark`: `Processed 6 images`
  - `ls apps/kids/public/art | wc -l`: 37
  - `find ... -name "*-1600.webp" -size +400k`: no output (0 files over 400 KB). Folder total 1.7 MB.
  - Visual check: `world-map-v1-1600.webp` and `island-math-v1-1600.webp` viewed. Main sparkle is gone from both. **Partial:** faint leftover fragments of the sparkle (a small diamond and a triangle) remain just left of and above the covered square on the map. Island art is clean.
  - `pnpm --filter kids build`: exit 0; `dist/sw.js` contains `dl-art-v1`
  - `pnpm lint`: exit 0 (after eslint --fix on new files)
  - `pnpm format:check`: exit 0 (after prettier --write on new files)
- **Deviations from the card:**
  - `IslandId` is imported from `@dreamylearn/ui` (already exported there). `@dreamylearn/lesson-schema` does not export it yet (M2-01 not merged into this branch).
  - Branch was fast-forwarded to `milestone/m2` (99c710d) before starting, because the card is only on that branch.
  - Python was not available, so the Vite config edit was made with the Edit tool. The result is the same.
- **Notes for the next agent:**
  - The 9% watermark box in `cover-watermark.ts` does not fully cover the map's sparkle: the sparkle extends a little past the box on the left and top. Suggest the orchestrator decide whether to widen `WATERMARK_SHARE` (for example to about 0.12) and regenerate. That change needs a card or decision, so it is not made here. Re-run the images command after the change.
  - Once M2-01 lands, switch `art.ts` to the `lesson-schema` `IslandId` if that is the canonical source.
  - `pnpm install` was required in the worktree (sharp native binary loaded fine; pnpm reported blocked build scripts, which did not affect the run).
