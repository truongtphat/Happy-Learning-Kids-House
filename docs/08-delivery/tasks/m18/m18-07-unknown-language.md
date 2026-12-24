---
category: delivery
title: "M18-07 An unknown language no longer breaks a file"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-07
milestone: M18
feature: M18-FC
type: build
wave: 6
depends_on: [M18-06]
model: main
owns: [packages/lesson-schema/src/, apps/kids/src/features/packs/, apps/kids/src/features/parent/ChildForm.tsx, docs/03-content/lesson-pack-format.md]
---

# M18-07 An unknown language no longer breaks a file

## Goal
The only change in behavior in M18. An app that was not updated for a while, common on a tablet that is offline a lot, may meet a language it does not know. Today that makes the **whole** catalog or pack invalid. After this card only the unknown part is left out.

| File | Unknown language in | Today | New |
|---|---|---|---|
| Catalog | `contentLanguage` of a level | no island opens | that level is left out; an island without any level left counts as "coming soon" |
| Manifest | `lang` of a sound file | the pack's files are not fetched ahead | that file is left out |
| Lesson | `contentLanguage` | the lesson does not open | unchanged: the child cannot reach it, because its level is left out |
| Child | saved language | the form shows a value it does not offer | English |

## Files
| File | Purpose |
|---|---|
| `lesson-schema/src/known-languages.ts` | `keepKnownLevels(value: unknown): unknown`, `keepKnownFiles(value: unknown): unknown` |
| `features/packs/load-pack.ts` | uses them before `validateCatalog` and `validateManifest` |
| `ChildForm.tsx` | `toLanguage(child?.uiLocale)` |
| `lesson-pack-format.md` | the rule in two lines |

## Rules
- **Only the kids app is tolerant.** Building packs, `validate`, the Studio and the API refuse an unknown language as today, so a typing mistake never reaches a child unnoticed.
- The two functions only remove whole entries with a language that is a text but not in the list. Anything else that is wrong stays and is refused by the validation.
- They never throw and do not change the value they are given.

## Tests to write
| Test file | Asserts |
|---|---|
| `known-languages.test.ts` | the table above; a level without `contentLanguage` stays; `null`, text, a list and a number in the wrong place pass through; input unchanged |
| `load-pack.test.ts` (add) | a catalog with one French level loads and the rest is complete; the same for a sound file; a catalog broken in another way is still refused |
| `build-packs.test.ts` (add) | building with `fr` still fails |
| `MyPathScreen.test.tsx` (add) | a path with a lesson from the left-out level shows the others |
| `ChildForm.test.tsx` (add) | saved `fr` → English is selected |

## Checks
`pnpm test` · `pnpm --filter kids build`, `size` ≤ 137 KB. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report

Done 2026-12-24 by the main agent. All listed tests written and passing. An island that is live but has no level in the file itself is still refused: only an island emptied by leaving out unknown levels becomes "coming soon".
