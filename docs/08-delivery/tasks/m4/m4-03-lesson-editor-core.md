---
category: delivery
title: "M4-03 Lesson editor core: metadata, activity list, live validation"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/lesson-pack-format.md
  - 03-content/content-workflow.md
  - 08-delivery/tasks/m4/m4-13-admin-lessons.md
id: M4-03
milestone: M4
feature: M4-FD
type: build
wave: 6
depends_on: [M4-13]
model: haiku
owns: [apps/admin/package.json, pnpm-lock.yaml, apps/admin/src/features/editor/, apps/admin/src/features/lessons/VersionScreen.tsx, apps/admin/src/locales/]
---

# M4-03 Lesson editor core: metadata, activity list, live validation

## Goal
Replace the raw JSON textarea in `VersionScreen` with a structured editor for a **draft** version: lesson metadata, the activity list (add, remove, reorder, edit the fields every activity shares), and a live validation panel. Per-template fields (choices, pairs, items…) are added by M4-15 and M4-16 through the `ActivityForm` registry created here.

## Design decisions (do not change)
- Validation uses `validateLessonPack` from `@dreamylearn/lesson-schema` (add via `pnpm --filter admin add @dreamylearn/lesson-schema@workspace:*`). Errors are shown as a list with the path (`activities.2.choices`) and a "go to" link that focuses the activity. Saving a draft is **allowed with errors** (work in progress); "Submit for review" is disabled while errors remain, and the submit button's tooltip says why.
- Editor state is a plain object (`draft: unknown` → typed loosely as `Partial<LessonPack>`); no form library. Pure functions in `editor/draft-ops.ts`: `setObjective`, `setMinutes`, `setRewards`, `addActivity(type)`, `removeActivity(id)`, `moveActivity(id, direction)`, `updateActivity(id, patch)`, `setCurriculumTags`. All return new objects (immutable) and are unit-tested.
- `addActivity(type)` uses factories in `editor/activity-defaults.ts` that return a **schema-valid skeleton** for each of the five types (ids `a1`, `a2`… unique; two choices/pairs/items with placeholder text `"…"` in EN only). The skeleton for each type is checked by a test against `validateLessonPack`.
- Common activity fields edited here: `prompt` (EN, VI), `hint` (EN, VI, optional), `feedback.correct` and `feedback.retry` (EN, VI). EN is required; a missing VI shows a non-blocking "Vietnamese missing" badge (the content rule: both languages before publishing, see `docs/03-content/bilingual-model.md`).
- The `ActivityForm` registry: `editor/activity-forms.ts` exports `activityForms: Partial<Record<ActivityType, ComponentType<ActivityFormProps>>>`, empty at the end of this card except for a fallback `UnsupportedActivityForm` that shows a read-only JSON view and a note "Edit in the advanced JSON view". M4-15 and M4-16 register their forms.
- An "Advanced JSON" toggle keeps the old textarea for power users and unfinished templates; switching views re-parses and keeps one source of truth (the draft object).
- Autosave: no. Explicit "Save draft" button (calls the existing `saveContent`); unsaved changes warn on navigation with the router's blocker.
- Only the draft's author or an admin can edit (same rule as the server); otherwise the editor is read-only.

## Files
| File | Purpose |
|---|---|
| `features/editor/draft-ops.ts` (+ test) | pure immutable operations |
| `features/editor/activity-defaults.ts` (+ test) | valid skeletons per type |
| `features/editor/use-validation.ts` (+ test) | `validateLessonPack` → list of `{ path, message }`, debounced 200 ms |
| `features/editor/LessonEditor.tsx` (+ test) | layout: metadata, activity list, validation panel, save |
| `features/editor/MetadataForm.tsx` | objective, minutes, rewards, curriculum tags (framework select, code input) |
| `features/editor/ActivityList.tsx` | list with add menu (five types), move up/down, remove with confirm |
| `features/editor/CommonActivityFields.tsx` | prompt, hint, feedback |
| `features/editor/LocalizedTextField.tsx` | EN + VI inputs with the missing-VI badge |
| `features/editor/activity-forms.ts`, `UnsupportedActivityForm.tsx` | registry + fallback |
| `features/editor/ValidationPanel.tsx` | error list |
| `features/lessons/VersionScreen.tsx` | use `LessonEditor` for drafts |
| `locales/en.json`, `vi.json` | `editor.*` keys |

## Steps
1. `pnpm --filter admin add @dreamylearn/lesson-schema@workspace:*` (CLI). Confirm the admin bundle still builds.
2. Pure parts first (`draft-ops`, `activity-defaults`, validation mapping), with tests.
3. Components; all strings via `t()`, EN and VI added together. Labels are associated with inputs; the activity list is keyboard-usable (move buttons, not drag).
4. Wire into `VersionScreen`; keep the existing action buttons and the read-only JSON view for non-drafts.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `draft-ops.test.ts` | add/remove/move/update keep other activities untouched and do not mutate the input; ids stay unique |
| `activity-defaults.test.ts` | each type's skeleton wrapped in a minimal pack passes `validateLessonPack` |
| `use-validation.test.ts` | an empty draft yields errors with paths; a valid one yields none |
| `LessonEditor.test.tsx` | adding an activity updates the list; editing the objective calls onChange; submit disabled with errors; read-only for non-authors |

## Static checks
- `pnpm --filter admin typecheck` · `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → all pass

## Out of scope
Per-template forms (M4-15, M4-16), AI draft (M4-06), preview (M4-07), image/audio pickers (they come with the forms), autosave, drag-and-drop ordering.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
