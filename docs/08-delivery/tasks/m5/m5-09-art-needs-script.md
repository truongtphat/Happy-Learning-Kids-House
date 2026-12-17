---
category: delivery
title: "M5-09 Art checklist and art-slug helper for lessons"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-09
milestone: M5
feature: M5-FB
type: build
wave: 2
depends_on: []
model: haiku
owns: [content/src/art-slug.ts, content/src/art-slug.test.ts, content/src/art-needs.ts, content/src/art-needs.test.ts, content/scripts/list-art-needs.ts, content/package.json]
---

# M5-09 Art checklist and art-slug helper for lessons

## Goal
Tell the user which pictures each lesson still needs. Every picture item that has an emoji `symbol` and no `image` is an art need, and gets a stable file name from its English label.

## Files
| File | Purpose |
|---|---|
| `content/src/art-slug.ts` | `artSlug(label: string): string`: lower-case, remove everything except letters, digits and spaces, trim, spaces to `-`. `"Yo-yo"` → `yoyo`, `"ice cream"` → `ice-cream`, `"Apple"` → `apple`. Empty result → `''`. |
| `content/src/art-needs.ts` | `collectArtNeeds(lesson: LessonPack): ArtNeed[]` where `ArtNeed = { lessonId: string; activityId: string; slug: string; label: string; symbol: string }`. Walk every item (`choices`, `pairs[].item` and `pairs[].target`, `items`, and the `object` of `count-objects`); take items with `symbol` and no `image`; English label = the string label, or `label.en`; **skip** items whose slug is empty, or whose label contains a digit or is one character (numbers, letters, signs and dot groups are drawn by the app, not art). |
| `content/scripts/list-art-needs.ts` | Reads `content/catalog.json` and each `content/seed/<id>/lesson.json` (same helpers as `scripts/validate-seed.ts`), prints a table `slug`, `symbol`, `label`, `lessons` (comma list, unique), one row per unique slug sorted by slug, then `N pictures needed in M lessons`. Flag `--json` prints the rows as JSON. |
| `content/package.json` | script `"art-needs": "tsx scripts/list-art-needs.ts"` |

## Steps
1. Write the three files as above (named exports, no default exports).
2. Add the script line to `content/package.json`.

## Tests to write (don't run; gate M5-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `art-slug.test.ts` | slugs plain, spaced, hyphenated and capitalised labels | the four examples above |
| `art-slug.test.ts` | returns empty for symbols only | `artSlug('??')` → `''` |
| `art-needs.test.ts` | finds choices, pairs, sequence items and the counted object | build a small lesson per activity type with `buildLessonPack` from `@dreamylearn/lesson-schema/testing`; assert the slugs |
| `art-needs.test.ts` | skips items that already have an image | an item with `image` is not listed |
| `art-needs.test.ts` | skips digits, single letters and items without a symbol | `"3"`, `"B"`, `"2 apples"`, a label without `symbol` |
| `art-needs.test.ts` | uses the English text of a localized label | `{ en: 'apple', vi: 'quả táo' }` → `apple` |

## Static checks (run these, all must pass)
- `pnpm --filter @dreamylearn/content typecheck` → exit 0
- `pnpm --filter @dreamylearn/content art-needs` → prints the table and a final `N pictures needed in M lessons` line
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
- Writing `image` into lessons (card M5-14), generating art.

## Report (filled in by the sub-agent)
- **Summary:** Added `artSlug`, `collectArtNeeds` and the `art-needs` script (table, `--json`) with tests written but not run.
- **Files changed:** `content/src/art-slug.ts`, `content/src/art-slug.test.ts`, `content/src/art-needs.ts`, `content/src/art-needs.test.ts`, `content/scripts/list-art-needs.ts`, `content/package.json`, this card.
- **Static checks + results:** `pnpm --filter @dreamylearn/content typecheck` exit 0; `pnpm --filter @dreamylearn/content art-needs` exit 0, ends with `42 pictures needed in 19 lessons`; `pnpm lint` exit 0 (one pre-existing warning in `apps/kids`, not touched); `pnpm format:check` exit 0.
- **Deviations from the card:** none.
- **Notes for the next agent:** Dot-group items (`one-dot`, `two-dots`, `three-dots`, label "one dot" etc.) are listed as art needs because the card's skip rules (digits, single letters, no symbol) do not cover them, though the card's goal text says dot groups are drawn by the app. Suggest deciding in M5-TA or a follow-up whether to skip them. Math signs and similar one-character labels are skipped by the single-letter rule.
