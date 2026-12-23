---
category: delivery
title: "M10-04 Editor: one activity at a time"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-04
milestone: M10
feature: M10-FC
type: build
wave: 3
depends_on: [M10-03]
model: main
owns: [apps/admin/src/features/editor/, apps/admin/src/features/lessons/VersionScreen.tsx]
---

# M10-04 Editor: one activity at a time

## Goal
Editing a lesson no longer means scrolling 16 screens.

## Changes
| Part | Change |
|---|---|
| Layout | From 1200 px three columns: activity list, form, preview area (filled by M10-07). Below that one column, with the list as a row of steps |
| Activity list | Lesson details first, then the activities; a warning mark with the number of problems; add, move and remove as today |
| Form | Only the chosen activity. EN and VI side by side; hint and feedback folded; picture shown next to its field |
| Checks | Plain sentences instead of schema paths, and each one opens the field. Problems the schema reports and we have no sentence for are still listed. A missing Vietnamese text is shown as something to fix |
| Top bar | Title, status, saved or unsaved, Save, Send for review. A reviewer sees the lesson read-only with Send back (asks for a note) and Publish (asks to confirm) |
| JSON view | Stays, for admins, under "Advanced JSON" |

## Rules
- Drafts, transitions, permissions and the unsaved-changes warning do not change. The server still decides.
- A missing VI text blocks sending for review in the Studio only; the schema keeps VI optional, so existing lessons stay valid.
- If the form needs more than ~300 new lines, split it: layout and list first, checks second.

## Tests to write
| Test file | Asserts |
|---|---|
| existing editor, form and `VersionScreen` tests | stay green without being weakened; only layout-specific lookups may change |
| `lesson-checks.test.ts` | each sentence; unknown schema problems are kept; order follows the activities |
| `LessonEditor.test.tsx` | choosing an activity shows only its form; a check opens and focuses its field; removing the chosen activity selects a neighbor |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report

Done 2026-12-23.
- One activity at a time, chosen in `ActivityOutline` (column from 1200 px, numbered steps below). `lesson-checks.ts` lists what to fix in plain sentences; each opens and focuses its field, also inside the folded part. The preview column comes with M10-07.
- **Missing Vietnamese now blocks "Submit for review"** in the Studio. The API still accepts it (the schema has VI optional).
- Bug fixed: the picture list stored the full storage path, which publishing refuses. It now stores the file name.
- Bug fixed: when the connection was lost, a save never finished and gave no message. `api-client.ts` now turns it into the "No connection" message on every screen, and a lost connection no longer signs anybody out in the middle of editing.
- JSON view: admins only, as planned. Back returns to the same search and filter.
- Existing tests: lookups changed for the new layout; the JSON test signs in as admin; "request changes" now goes through the dialog. 197 Studio tests pass. Checked at 1366, 820 and 375 px in both languages: no overflow.
