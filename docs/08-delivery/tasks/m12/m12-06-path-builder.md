---
category: delivery
title: "M12-06 Parent area: make and give paths"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
id: M12-06
milestone: M12
feature: M12-FC
type: build
wave: 6
depends_on: [M12-04]
model: main
owns: [apps/kids/src/features/parent/paths/, apps/kids/src/features/parent/ParentTabs.tsx]
---

# M12-06 Parent area: make and give paths

## Goal
A parent makes a path in a few minutes, on a phone too, and gives it to a child.

## Screens
| Screen | Holds |
|---|---|
| Paths (new tab) | One card per path: name, number of lessons, who has it, Edit, Delete (with a question), and "Who is this path for?" with a switch per child |
| Editor | Name; "In this path" with move up, move down and remove; "Find a lesson" with search, subject filter and Add |

## Files
`parent/paths/`: `PathsScreen.tsx`, `PathCard.tsx`, `PathEditor.tsx`, `LessonPicker.tsx`, `ChosenLessons.tsx`, `paths-api.ts`, and the pure `path-draft.ts` (add, move, remove, limits, subject mix) and `find-lessons.ts` (EN and VI titles, ignoring case and accents). Loaded only when the tab opens.

## Rules
- Subjects are English, Tiếng Việt and Math, from the island paths. Lessons are grouped by level.
- Buttons for moving, no dragging: works by touch, keyboard and screen reader. Focus stays on the moved lesson and the new place is announced.
- Five or more lessons of one subject show the variety hint. It never blocks saving.
- Giving a path to a child who has another one first says which one it replaces.
- Lessons no longer in the catalog are taken out when editing, with a note.
- Leaving with unsaved changes asks first. When saving fails, the draft stays.
- After giving or changing the active child's path on this device, a sync starts.
- Making a path needs internet. That is an adult screen, so it never blocks play.

## Tests to write
| Test file | Asserts |
|---|---|
| `path-draft.test.ts` | add, no duplicates, limit 30, move at both ends, mix hint |
| `find-lessons.test.ts` | "dem" finds "Đếm"; subject filter; no match |
| `PathEditor.test.tsx` | save sends the order; error keeps the draft; unsaved question; focus after moving |
| `PathsScreen.test.tsx` | empty, load error, give, replace, take away, delete |

## Static checks
As M12-05.

## Out of scope
Minutes per lesson and curriculum filters (the catalog has neither), ready-made paths, copying a path.

## Report

Done 2026-12-23. 106 parent-area tests pass. Looked at with a mocked API at 375, 820 and 1366 px in Vietnamese and 375 px in English.

- The question box of the lesson player is now the shared `ModalDialog`, also used for "Leave without saving?". Changing the tab, Cancel and the browser's Back ask; "Log out" does not.
- One text more than planned: "Leave" / "Thoát".
- On a phone the buttons of a chosen lesson stand under its name, because the names were squeezed next to them.
