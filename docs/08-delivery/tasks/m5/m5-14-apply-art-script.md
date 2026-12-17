---
category: delivery
title: "M5-14 Apply finished art to lessons"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-14
milestone: M5
feature: M5-FB
type: build
wave: 3
depends_on: [M5-09]
model: haiku
owns: [content/src/apply-art.ts, content/src/apply-art.test.ts, content/scripts/apply-art.ts, content/package.json, content/art/README.md]
---

# M5-14 Apply finished art to lessons

## Goal
When the user's finished pictures are saved in `content/art/<slug>.webp`, one command wires them into every lesson: sets `image` on matching items and copies the file into each lesson folder (a pack holds only its own files). Items without a picture keep their emoji, so art can arrive in parts.

## Files
| File | Purpose |
|---|---|
| `content/src/apply-art.ts` | `applyArt(lesson: LessonPack, availableSlugs: Set<string>): { lesson: LessonPack; used: string[] }`. For each item that `collectArtNeeds` (M5-09) would list and whose slug is in `availableSlugs`, set `image = '<slug>.webp'`. Keep `symbol` and every other field unchanged. `used` = unique slugs applied. Pure: returns a new object. |
| `content/scripts/apply-art.ts` | Reads the slugs from `content/art/*.webp`; for each catalog lesson: runs `applyArt`, rewrites `lesson.json` (2-space JSON, trailing newline) only if something changed, copies each used file into `content/seed/<lessonId>/`. Prints `applied N images in M lessons` and every `content/art` file no lesson uses (`unused: <name>`). Exit 0. |
| `content/art/README.md` | Rules: files are `<slug>.webp`, 512×512, ≤ 40 KB, original art (brand-art skill rules); the slug comes from `pnpm --filter @dreamylearn/content art-needs` |
| `content/package.json` | script `"apply-art": "tsx scripts/apply-art.ts"` |

## Steps
1. Implement `apply-art.ts` reusing `collectArtNeeds` and `artSlug` from M5-09 (do not copy their logic).
2. Write the script and README; add the package script.

## Tests to write (don't run; gate M5-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `apply-art.test.ts` | sets image where the slug is available | item gets `image: 'cat.webp'`, `symbol` kept |
| `apply-art.test.ts` | leaves items without art alone | slug not in set → unchanged |
| `apply-art.test.ts` | does not mutate its input | original lesson object unchanged |
| `apply-art.test.ts` | is idempotent | second run → same result, `used` empty |
| `apply-art.test.ts` | covers every activity type | one item per type gets an image |

## Static checks (run these, all must pass)
- `pnpm --filter @dreamylearn/content typecheck` → exit 0
- `pnpm --filter @dreamylearn/content apply-art` with an empty `content/art` → `applied 0 images in 0 lessons` and `git status --porcelain content/seed` is empty
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
- Image optimisation, the CMS media library.

## Report (filled in by the sub-agent)
- **Summary:** `applyArt` (pure) sets `image = '<slug>.webp'` on items that M5-09's `collectArtNeeds` lists and whose slug is available. The script applies all catalog lessons, rewrites changed `lesson.json` files and copies the used pictures into each lesson folder. Tests written, not run.
- **Files changed:** `content/src/apply-art.ts` (new), `content/src/apply-art.test.ts` (new), `content/scripts/apply-art.ts` (new), `content/art/README.md` (new), `content/package.json` (script `apply-art`), `content/src/art-needs.ts` (exports `itemsOf` and `englishLabel`, see Deviations), this card's Report.
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/content typecheck` → exit 0
  - `pnpm --filter @dreamylearn/content apply-art` with empty `content/art` → `applied 0 images in 0 lessons`; `git status --porcelain content/seed` empty
  - `pnpm lint` → exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched)
  - `pnpm format:check` → exit 0
- **Deviations from the card:**
  - `content/src/art-needs.ts` (M5-09, not in `owns`): added `export` to `itemsOf` and `englishLabel` so `apply-art.ts` can walk items without copying their logic.
  - The script prints `unused:` only for `*.webp` files in `content/art`, so `README.md` is not reported.
  - "applied N images" counts image files placed, summed over lessons (`used.length` per lesson); "M lessons" counts lessons that changed.
- **Notes for the next agent:**
  - The script loads catalog lesson IDs the same way as `scripts/list-art-needs.ts`. That is two copies of a ~10-line loader; extract to `content/src` if a third appears.
  - Art files for a slug used in several lessons are copied into each of those lesson folders.
  - Branch was fast-forwarded to `milestone/m5` (77ff01c) before starting, since M5-09 is required.
