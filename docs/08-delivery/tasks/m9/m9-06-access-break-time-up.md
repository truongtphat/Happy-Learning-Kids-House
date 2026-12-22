---
category: delivery
title: "M9-06 Access, break and time-up screens"
status: todo
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-06
milestone: M9
feature: M9-FB
type: build
wave: 2
depends_on: [M9-01]
model: main
owns: [apps/kids/src/features/access/, apps/kids/src/features/time-limit/, apps/kids/src/features/eye-health/]
---

# M9-06 Access, break and time-up screens

## Goal
The quiet moments (waiting, resting, see you tomorrow) feel like part of the same world.

## Changes
| Screen | Change |
|---|---|
| Waiting, time up | Shared `QuietScreen`: large Nunu, title and one button on a plain card over the pale map |
| Break | Same card over the current screen; the bar that fills stays |
| Try a lesson | The two sample lessons as large cards with their island pictures |
| Open this device, renew | One centered panel like the parent area; adult text size |

## Rules
- **Only the look changes.** Guards, timers, PIN checks, renewal and the check with the server every minute are not touched.
- No countdown numbers, no pressure, no way around an ended pass.
- The break is announced as a dialog, as today. New: keyboard focus stays inside it (today Tab can reach the screen behind).
- `QuietScreen` lives in `apps/kids/src/shared/ui/`.

## Tests to write
| Test file | Asserts |
|---|---|
| existing access, time-limit and eye-health tests | all stay green |
| `BreakReminder.test.tsx` | Tab never leaves the break |
| `QuietScreen.test.tsx` | title is a heading; Nunu is named once; one main button |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
_Filled in when the card is done._
