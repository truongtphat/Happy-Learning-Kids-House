---
category: delivery
title: "M12-07 Parent area: four weeks of time and path progress"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
  - 05-policies/child-safety-and-privacy.md
id: M12-07
milestone: M12
feature: M12-FC
type: build
wave: 7
depends_on: [M12-06]
model: main
owns: [apps/kids/src/features/parent/dashboard/]
---

# M12-07 Parent area: four weeks of time and path progress

## Goal
The adult sees at a glance how much and what the child learns, so they can help.

## Changes
| Part | Change |
|---|---|
| Last 7 days | Same chart, from the last 7 of the 28 days |
| Last 4 weeks (new panel) | One row per 7 days up to today: dates, minutes, days played |
| Path (new panel) | Name and "4 of 10 lessons"; hidden without a path |
| Note | Time is from all devices and as of their last sync |

## Rules
- Plain numbers. No targets, red colors, arrows, or comparison with other children or weeks ([rule](../../../05-policies/child-safety-and-privacy.md#adult-supervision-and-online-time)).
- Weeks are added up in seconds, then rounded, as today.

## Files
`play-weeks.ts` (new, pure), `PlayWeeks.tsx` (new), `PathProgress.tsx` (new), `DashboardScreen.tsx`.

## Tests to write
| Test file | Asserts |
|---|---|
| `play-weeks.test.ts` | four weeks of seven days; days played; across a new year; rounding |
| `DashboardScreen.test.tsx` | chart shows 7 days; path panel with and without a path; EN and VI |

## Static checks
As M12-05.

## Report

Done 2026-12-23. 23 dashboard tests pass. Looked at at 375, 820 and 1366 px in Vietnamese and 375 px in English.

- The newest week is on top. The panels reuse "Learning paths" and "4 of 10 lessons" from the texts already there.
