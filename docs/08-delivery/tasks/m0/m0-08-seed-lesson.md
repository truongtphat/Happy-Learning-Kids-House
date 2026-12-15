---
category: delivery
title: "M0-08 Seed lesson"
status: done
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M0-08
milestone: M0
feature: M0-FB
type: build
wave: 3
depends_on: [M0-03]
model: haiku
owns: [content/]
---

# M0-08 Seed lesson

## Goal
One valid sample lesson in `content/seed`, plus `pnpm --filter @dreamylearn/content validate`, which checks every seed lesson against the schema.

## Files
| File | Purpose |
|---|---|
| `content/package.json` | Workspace package `content` |
| `content/tsconfig.json` | Extends the base config |
| `content/seed/lang-alpha-01/lesson.json` | Sample lesson |
| `content/scripts/validate-seed.ts` | Validator CLI |

## Steps
1. **`content/package.json`**: `{ "name": "content", "private": true, "type": "module", "scripts": { "validate": "tsx scripts/validate-seed.ts", "typecheck": "tsc --noEmit" } }`. Then `pnpm --filter @dreamylearn/content add @dreamylearn/lesson-schema@workspace:*` and `pnpm --filter @dreamylearn/content add -D tsx typescript @types/node`.
2. **`content/tsconfig.json`**: `{ "extends": "../tsconfig.base.json", "compilerOptions": { "types": ["node"] }, "include": ["scripts"] }`
3. **`lesson.json`**: copy the example in `docs/03-content/lesson-pack-format.md` § Example (remove the `//` comment line), then make it 3 activities:
   - `a1` listen-and-pick (as in the doc, correct = B)
   - `a2` listen-and-pick: same shape, target audio `letter-d-emma.webm`, choices C, D (correct), E
   - `a3` tap-choice: prompt `{ "en": "Which one is the letter A?", "vi": "Đâu là chữ A?" }`, choices A (correct), E, C, same feedback; no `targetAudio`
   Keep the `curriculum` array; set the vn-gdpt-2018 `code` to `"english-g1-letters"`.
4. **`scripts/validate-seed.ts`**
```ts
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateLessonPack } from '@dreamylearn/lesson-schema';

const SEED_DIR = join(import.meta.dirname, '..', 'seed');
const lessonFolders = readdirSync(SEED_DIR, { withFileTypes: true }).filter((entry) => entry.isDirectory());
let failures = 0;
for (const folder of lessonFolders) {
  const file = join(SEED_DIR, folder.name, 'lesson.json');
  const result = validateLessonPack(JSON.parse(readFileSync(file, 'utf8')));
  if (!result.ok) {
    failures += 1;
    console.error(`✗ ${folder.name}\n  ${result.errors.join('\n  ')}`);
  }
}
if (failures > 0) process.exit(1);
console.log(`OK: ${lessonFolders.length} lessons valid`);
```

## Tests to write
None as unit tests; gate M0-TB runs the validator on a valid and a deliberately broken copy.

## Static checks (all must pass)
- `pnpm install` → exit 0
- `pnpm --filter @dreamylearn/content typecheck` → exit 0
- `pnpm --filter @dreamylearn/content validate` → prints `OK: 1 lessons valid`
- `pnpm format:check` → exit 0

## Out of scope
Real media files, more lessons (M2-15).

## Report (filled in by the sub-agent)
- **Summary:** Added the `content` workspace package with the seed lesson `lang-alpha-01` (3 activities: two listen-and-pick, one tap-choice) and the seed validator script.
- **Files changed:** `content/package.json`, `content/tsconfig.json`, `content/seed/lang-alpha-01/lesson.json`, `content/scripts/validate-seed.ts`, `pnpm-lock.yaml` (new workspace deps), this card's Report.
- **Static checks + results:** `pnpm install` exit 0; `pnpm --filter @dreamylearn/content typecheck` exit 0; `pnpm --filter @dreamylearn/content validate` prints `OK: 1 lessons valid`; `pnpm format:check` exit 0 (after prettier --write on the two new files).
- **Deviations from the card:** Prettier reformatted `lesson.json` and `validate-seed.ts` (line wrapping only, no content change). The a2 `promptAudio` filenames use `a2-prompt-*` (same shape as a1). The a3 tap-choice has no `promptAudio`, since the card does not list one.
- **Notes for the next agent:** Audio and image filenames are placeholders; the media files do not exist yet (out of scope, M2-15). The validator does not check that referenced files exist.
