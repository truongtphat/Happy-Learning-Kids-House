---
category: delivery
title: "M14-10 Parent area: lesson record, Art corner, sign-out warning"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-10
milestone: M14
feature: M14-FA
type: build
wave: 4
depends_on: [M14-06, M14-07]
model: main
owns: [apps/kids/src/features/parent/, apps/kids/src/features/access/]
---

# M14-10 Parent area: lesson record, Art corner, sign-out warning

## Goal
The adult sees the [learning record](../../../01-product/learning-record-spec.md#what-the-adult-sees), and never deletes drawings without knowing.

## Files
| File | Purpose |
|---|---|
| `parent/dashboard/LessonRecord.tsx`, `lesson-record-api.ts` | replaces the panel "Latest lessons" |
| `parent/dashboard/ArtWeek.tsx`, `play-weeks.ts` | Art corner in the last 7 days |
| `parent/sign-out.ts`, `ParentArea.tsx` | new result `drawingsWillBeLost` with the count |
| `parent/ChildrenScreen.tsx`, `access/link-device.ts` and its screen | the same warning before deleting a child or changing the linked child |

## Rules
- Order: last played first. Five, then "Show all". A lesson no longer in the catalog shows its last known name or is left out.
- Minutes are rounded; under one minute shows "1 min". No time known: "–".
- The Art corner panel appears after the first visit. Without one: nothing, no advice to use it.
- No colors for good or bad, no percent, no average, no comparison.
- Warning count: drawings of the children that would be cleared; the linked child's stay and are not counted. With unsaved progress and drawings, both are named in one question.
- `summary.recent` is no longer used; the API field is removed one milestone later, because older app versions still read it.

## Tests to write
| Test file | Asserts |
|---|---|
| `LessonRecord.test.tsx` | order, show all, unfinished, unknown time, loading error with retry |
| `ArtWeek.test.tsx` | minutes and drawings; hidden without a visit |
| `sign-out.test.ts` | warns with the right number; not for the linked child; continues after "yes" |
| `link-device.test.ts` | warns before the old child's data is cleared |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `i18n-check` and `ux-review` skills.

## Report

Done 2026-12-25.
- `signOut` gives back what would be lost (`unsavedProgress`, `drawings`), so one question names both.
- Deleting the account warns about drawings, too; the card had left it out.
- The code for another child is used up when it is sent, and only the answer tells which child it is for. So the warning stands above the button, with "If this code is for another child".
- A lesson that is no longer in the catalog is left out.
- `summary.recent` is not read any more. Remove the field from the API in the next milestone.
