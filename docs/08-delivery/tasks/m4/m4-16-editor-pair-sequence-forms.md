---
category: delivery
title: "M4-16 Editor forms: drag-match and sequence"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/lesson-pack-format.md
  - 08-delivery/tasks/m4/m4-15-editor-choice-forms.md
id: M4-16
milestone: M4
feature: M4-FD
type: build
wave: 8
depends_on: [M4-15]
model: haiku
owns: [apps/admin/src/features/editor/forms/pairs/, apps/admin/src/features/editor/activity-forms.ts, apps/admin/src/locales/]
---

# M4-16 Editor forms: drag-match and sequence

## Goal
The last two activity forms, registered in `activityForms`. Schemas: `drag-match.ts`, `sequence.ts`, `item.ts`. Runs after M4-15 because both edit `activity-forms.ts` and the locale files. Reuse M4-15's label/symbol field components (extract an `ItemFields` component from `ChoiceListEditor` into `forms/shared/` **only if** M4-15 did not already; if you move files, update M4-15's imports and keep its tests green).

## Design decisions (do not change)
- `drag-match`: 2–4 pairs; each pair has an auto id (`p1`…), an `item` and a `target`, each edited with `ItemFields` (label plain or `{en, vi}`, symbol, hideLabel). Add/remove within limits.
- `sequence`: 3–5 items **in the correct order** (the player shuffles); the form says so in helper text, shows the order number, and has move up/down buttons (no drag). Auto ids `s1`…
- Pure helpers `forms/pairs/pair-ops.ts` (`addPair`, `removePair`) and `forms/pairs/sequence-ops.ts` (`addItem`, `removeItem`, `moveItem`); immutable, tested.

## Files
| File | Purpose |
|---|---|
| `forms/pairs/pair-ops.ts`, `sequence-ops.ts` (+ tests) | pure operations |
| `forms/pairs/DragMatchForm.tsx`, `SequenceForm.tsx` (+ tests) | forms |
| `activity-forms.ts` | register both |
| `locales/en.json`, `vi.json` | `editor.pairs.*`, `editor.sequence.*` |

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `pair-ops.test.ts` / `sequence-ops.test.ts` | limits (2–4, 3–5), move keeps ids, order after move, ids unique |
| `DragMatchForm.test.tsx` | edits produce a schema-valid activity (via `validateLessonPack` in a minimal pack), buttons disabled at limits |
| `SequenceForm.test.tsx` | move up/down changes the order, read-only disables controls |

## Static checks
- `pnpm --filter admin typecheck` · `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → all pass

## Out of scope
Image picker, drag-and-drop ordering.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
