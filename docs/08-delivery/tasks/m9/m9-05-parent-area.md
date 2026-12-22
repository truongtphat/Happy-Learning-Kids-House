---
category: delivery
title: "M9-05 Parent area in the new look"
status: todo
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-05
milestone: M9
feature: M9-FB
type: build
wave: 2
depends_on: [M9-01]
model: main
owns: [apps/kids/src/features/parent/]
---

# M9-05 Parent area in the new look

## Goal
Grown-ups find minutes, lessons and access at a glance. **Only the look changes:** no new setting, no change to sign-in, passes, consent or data.

## Changes
| Screen | Change |
|---|---|
| Gate, sign-in and sign-up | One centered panel; the sign-up shows consent and the privacy link before the button, as today |
| Children | One panel per child: picture, name, access date and Play first; Edit, PIN and Delete below |
| Progress | One page: finished lessons, stars and minutes; chart of the week; skills; access date with Change. The recent lessons stay |
| Settings | One panel per topic: language, time limit, grown-up PIN, data, delete account |
| Who is playing, picture PIN | Same large tiles as in the lessons |

## Rules
- Adult style: text ≥ 16 px, targets ≥ 44 px. Two columns from 900 px, one column below.
- Do not add a number the API does not send. "Tries" is replaced by the minutes of the last 7 days, summed from `playDays`.
- The sign-up consent text and `consent-version.ts` do not change (they wait for the lawyer).
- Shared pieces (`Panel`, `Field`) go to `parent/shared/` once they are used three times.

## Tests to write
| Test file | Asserts |
|---|---|
| existing parent tests | all stay green without being weakened; only layout-specific lookups may change |
| `DashboardScreen.test.tsx` | minutes of the week are summed; access date shown; no access shown |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
_Filled in when the card is done._
