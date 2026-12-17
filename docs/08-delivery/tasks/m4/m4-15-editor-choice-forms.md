---
category: delivery
title: "M4-15 Editor forms: tap-choice, listen-and-pick, count-objects"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/lesson-pack-format.md
  - 08-delivery/tasks/m4/m4-03-lesson-editor-core.md
id: M4-15
milestone: M4
feature: M4-FD
type: build
wave: 7
depends_on: [M4-03]
model: haiku
owns: [apps/admin/src/features/editor/forms/choice/, apps/admin/src/features/editor/activity-forms.ts, apps/admin/src/locales/]
---

# M4-15 Editor forms: tap-choice, listen-and-pick, count-objects

## Goal
Per-template forms for three activity types, registered in the `activityForms` registry from M4-03. The schemas are in `packages/lesson-schema/src/activities/` (`tap-choice.ts`, `listen-and-pick.ts`, `count-objects.ts`, `choice.ts`, `item.ts`, `audio.ts`).

## Design decisions (do not change)
- Props: `ActivityFormProps<T> = { activity: T; onChange: (next: T) => void; readOnly: boolean }` (defined in M4-03's `activity-forms.ts`; reuse it).
- Shared piece `ChoiceListEditor` (2–4 choices): per choice an id (auto `c1`…, not editable), label (plain text OR `{en, vi}`: a toggle "Same in both languages / Translated"), optional symbol (≤ 8 chars), optional `hideLabel`, radio "correct" (exactly one; the UI enforces it). Add/remove respects min 2 / max 4. Image field: a text input for the image path with helper text; the media picker arrives later.
- `listen-and-pick`: also `targetCaption` (EN, VI via `LocalizedTextField`) and `targetAudio` shown **read-only** as "Audio is generated or uploaded later" with the list of existing slot files (no editing here).
- `count-objects`: `object` (label, symbol), `count` 1–10 (number input), `choices` 2–4 integers 0–20 that must include `count` (show an inline error when it does not; the schema's own check stays the authority).
- Pure helpers in `forms/choice/choice-ops.ts`: `addChoice`, `removeChoice`, `setCorrect`, `ensureCountInChoices`. Immutable, tested.
- Every field has a visible label; errors are not shown here (the validation panel owns them).

## Files
| File | Purpose |
|---|---|
| `forms/choice/choice-ops.ts` (+ test) | pure operations |
| `forms/choice/ChoiceListEditor.tsx` (+ test) | shared list editor |
| `forms/choice/TapChoiceForm.tsx`, `ListenAndPickForm.tsx`, `CountObjectsForm.tsx` (+ tests) | the three forms |
| `activity-forms.ts` | register the three |
| `locales/en.json`, `vi.json` | `editor.choice.*`, `editor.count.*` keys |

## Steps
1. Pure `choice-ops` first.
2. `ChoiceListEditor`, then the three forms. Import types from `@dreamylearn/lesson-schema`.
3. Register in `activity-forms.ts` (the only edit there).

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `choice-ops.test.ts` | add stops at 4, remove stops at 2, `setCorrect` leaves exactly one correct, ids unique after add/remove |
| `ChoiceListEditor.test.tsx` | edit label, switch to translated, pick correct, buttons disabled at limits |
| `TapChoiceForm.test.tsx` / `ListenAndPickForm.test.tsx` | edits call `onChange` with a schema-valid activity (check with `validateLessonPack` in a minimal pack); read-only disables inputs |
| `CountObjectsForm.test.tsx` | count change keeps it in the choices; invalid choice numbers are clamped to 0–20 |

## Static checks
- `pnpm --filter admin typecheck` · `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → all pass

## Out of scope
Image upload/picker, audio editing, drag-match and sequence forms (M4-16).

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
