---
category: delivery
title: "M2-27 build-packs: seed content to player packs"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M2-27
milestone: M2
feature: M2-FA
type: build
wave: 4
depends_on: [M2-15]
model: haiku
owns: [content/src/, content/scripts/build-packs.ts, content/package.json, content/tsconfig.json, content/vitest.config.ts, apps/kids/package.json, .gitignore]
---

# M2-27 build-packs: seed content to player packs

## Goal
A script that turns `content/catalog.json` + `content/seed/<lessonId>/` into exactly the files the player fetches: `apps/kids/public/packs/catalog.json` and, per lesson, `packs/<lessonId>/v<version>/lesson.json` + `manifest.json` (formats: [pack format](../../../03-content/lesson-pack-format.md#pack-manifest-and-catalog)). The output is **generated and git-ignored**; the kids `dev` and `build` scripts run it first, so it's always current. It stands in for CMS publishing until M4.

## Files
| File | Purpose |
|---|---|
| `content/src/build-packs.ts` + `.test.ts` | `buildPacks(contentDir, outDir)` |
| `content/scripts/build-packs.ts` | CLI wrapper |
| `content/package.json` | Scripts `build-packs`, `test`; `vitest` dev dependency |
| `content/tsconfig.json` | Include `src` |
| `content/vitest.config.ts` | `environment: 'node'` (as in `packages/lesson-schema`) |
| `apps/kids/package.json` | `packs` script; `dev`/`build` run it first |
| `.gitignore` | Ignore `apps/kids/public/packs/` |

## Steps
1. `pnpm --filter @dreamylearn/content add -D vitest` (same major as the other packages: `^5`). In `content/package.json` add scripts `"build-packs": "tsx scripts/build-packs.ts"` and `"test": "vitest run"`. In `content/tsconfig.json` set `"include": ["scripts", "src", "vitest.config.ts"]`.
2. **`content/src/build-packs.ts`**
```ts
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

import {
  type PackFile, type PackManifest, validateCatalog, validateLessonPack,
} from '@dreamylearn/lesson-schema';

const IMAGE_EXTENSIONS = new Set(['.webp', '.avif', '.png', '.jpg', '.jpeg']);

export type BuildResult = { lessons: number; files: number };

/** Rebuilds outDir from scratch, so removed lessons disappear. Throws on any invalid input. */
export function buildPacks(contentDir: string, outDir: string): BuildResult {
  const catalogResult = validateCatalog(readJson(join(contentDir, 'catalog.json')));
  if (!catalogResult.ok) throw new Error(`catalog.json: ${catalogResult.errors.join('; ')}`);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  let lessons = 0;
  let files = 0;
  for (const island of catalogResult.value.islands) {
    for (const level of island.levels) {
      for (const ref of level.lessons) {
        files += writePack(join(contentDir, 'seed', ref.lessonId), join(outDir, ref.lessonId, `v${ref.version}`), ref);
        lessons += 1;
      }
    }
  }
  writeFileSync(join(outDir, 'catalog.json'), JSON.stringify(catalogResult.value));
  return { lessons, files: files + 1 };
}
```
   with helpers:
   - `readJson(path)`: `JSON.parse(readFileSync(path, 'utf8'))`.
   - `writePack(seedDir, packDir, ref)`: validate `seedDir/lesson.json` with `validateLessonPack` (throw `"<lessonId>: <errors>"`), and throw if its `lessonId` differs from `ref.lessonId`. `mkdirSync(packDir, { recursive: true })`; write the **validated** lesson as compact JSON to `packDir/lesson.json`; build `files: PackFile[]` starting with `{ path: 'lesson.json', bytes: <bytes written>, kind: 'lesson' }`; for every other file in `seedDir` (sorted): if its extension is in `IMAGE_EXTENSIONS` copy it (`writeFileSync(join(packDir, name), readFileSync(...))`) and add `{ path: name, bytes: statSync(...).size, kind: 'image' }`; any other extension → throw `"<lessonId>: unsupported file <name>"` (audio arrives with TTS in M4). Write `manifest.json` = `{ schemaVersion: 1, lessonId, version, files } satisfies PackManifest`. Return the number of files written (lesson + images + manifest).
3. **`content/scripts/build-packs.ts`**
```ts
import { join } from 'node:path';

import { buildPacks } from '../src/build-packs';

const contentDir = join(import.meta.dirname, '..');
const outDir = join(contentDir, '..', 'apps', 'kids', 'public', 'packs');
const result = buildPacks(contentDir, outDir);
console.log(`OK: built ${result.lessons} lesson packs (${result.files} files)`);
```
4. **`apps/kids/package.json`** scripts:
   - `"packs": "pnpm --filter @dreamylearn/content build-packs"`
   - `"dev": "pnpm packs && vite"`
   - `"build": "pnpm packs && tsc --noEmit && vite build"`
5. **`.gitignore`**: add `apps/kids/public/packs/` under a `# generated` comment.

## Tests to write (don't run; gate M2-TA runs them)
`content/src/build-packs.test.ts` writes a tiny content folder into `mkdtempSync(join(tmpdir(), 'dl-packs-'))` (removed in `afterEach` with `rmSync(..., { recursive: true, force: true })`): `catalog.json` from `buildCatalog()` (only keep one live island with lesson `lang-letters-01`, others `coming_soon` with no levels), and `seed/lang-letters-01/lesson.json` from `buildLessonPack({ lessonId: 'lang-letters-01' })` (both from `@dreamylearn/lesson-schema/testing`).
| Test name | Asserts |
|---|---|
| `builds lesson, manifest and catalog` | result `{ lessons: 1, files: 3 }`; `out/lang-letters-01/v1/lesson.json` parses with `lessonId: 'lang-letters-01'`; `out/catalog.json` exists |
| `the manifest lists files with sizes` | `validateManifest(manifest).ok`; its `lesson.json` entry's `bytes` equals the file's real size |
| `copies images into the manifest` | add `seed/lang-letters-01/cat.webp` (any bytes) → manifest has `{ path: 'cat.webp', kind: 'image' }` and the file is copied |
| `rejects an invalid lesson` | lesson with `schemaVersion: 2` → throws, message contains `lang-letters-01` |
| `rejects unknown files` | `seed/lang-letters-01/notes.txt` → throws `unsupported file notes.txt` |
| `removes old output` | a stray `out/old/x.json` before building → gone afterwards |

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/content typecheck` → exit 0
- `pnpm --filter @dreamylearn/content build-packs` → prints `OK: built 6 lesson packs (13 files)` (6 × lesson + manifest, + catalog); then `git status --porcelain apps/kids/public` → no output (ignored)
- `pnpm --filter kids build` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0 (the generated folder is git-ignored; if Prettier checks it, add `apps/kids/public/packs` to `.prettierignore` and report it)

## Out of scope
Seed content (M2-15), audio in packs (M4), uploading to R2 (M4).

## Report (filled in by the sub-agent)
- **Summary:** Added `buildPacks(contentDir, outDir)` (rebuilds the packs folder from `catalog.json` + `seed/`, validating every lesson and manifest), the CLI wrapper, the `build-packs` and `test` scripts, vitest config, and the kids `packs` script wired into `dev` and `build`. Tests written but not run (per card).
- **Files changed:** `content/src/build-packs.ts`, `content/src/build-packs.test.ts`, `content/scripts/build-packs.ts`, `content/package.json` (scripts, vitest dev dep), `content/tsconfig.json` (include), `content/vitest.config.ts` (new), `apps/kids/package.json` (`packs` script, `dev`/`build`), `.gitignore` (`apps/kids/public/packs/`), `pnpm-lock.yaml` (vitest via `pnpm add`).
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/content typecheck`: exit 0
  - `pnpm --filter @dreamylearn/content build-packs`: `OK: built 6 lesson packs (13 files)`; `git status --porcelain apps/kids/public`: no output (ignored)
  - `pnpm --filter kids build`: exit 0
  - `pnpm lint`: exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, outside `owns`, not touched)
  - `pnpm format:check`: exit 0
- **Deviations from the card:** none in code. Lint autofix (import sort) and Prettier were applied to the new test file only.
- **Notes for the next agent:** The worktree was reset to `milestone/m2` (c0a6469) before starting. Pack output lives in `apps/kids/public/packs/` and is regenerated by `pnpm packs` (run automatically by kids `dev`/`build`).
