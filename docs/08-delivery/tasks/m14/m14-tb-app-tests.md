---
category: delivery
title: "M14-TB Gate: Art corner and learning record from end to end"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-TB
milestone: M14
feature: M14-FB
type: test
wave: 6
depends_on: [M14-TA, M14-07, M14-08, M14-09, M14-10, M14-11]
model: main
owns: [apps/kids/e2e/, apps/kids/e2e-stack/, apps/admin/e2e-stack/]
---

# M14-TB Gate: Art corner and learning record from end to end

## Goal
Prove the whole way: Studio → child → offline → parent.

## Before the run
- `draw.spec.ts`: draw, undo, redo with equal pixels; close and continue; offline after the first visit; two-finger zoom without a mark; resting hand; pen and finger; line art stays after erasing over it; two children on one device; all sizes of M14-08 without anything cut off and targets ≥ 56 px.
- `draw-limits.spec.ts`: limit reached during a stroke → stroke finished, saved, card, evening screen; next day it can be continued.
- Stack: new picture in the Studio → hidden → published → colored offline → minutes and drawings appear for the parent. One lesson with a wrong answer → right numbers in the record. Sign-out names the drawings.
- **No drawing leaves the device:** record every request during a drawing session; none has a picture or stroke data.
- `a11y.spec.ts`: gallery, desk, record, Studio pages.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm test` | all pass |
| 2 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 3 | `pnpm --filter kids e2e` | all pass |
| 4 | `pnpm --filter kids e2e:stack` (needs Docker) | all pass |
| 5 | Studio stack tests | all pass |
| 6 | Drawing for 60 s in Chrome with 4× slower CPU | 95 % of movements under 16 ms, memory stops growing |
| 7 | Saving a full page | no pause over 50 ms while drawing |
| 8 | `i18n-check` and `ux-review` skills | clean |

## Report
