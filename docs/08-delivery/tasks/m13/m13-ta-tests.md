---
category: delivery
title: "M13-TA Gate: scenes and Nunu in lessons"
status: in-progress
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-TA
milestone: M13
feature: M13-FB
type: test
wave: 6
depends_on: [M13-03, M13-04, M13-05, M13-06, M13-07]
model: main
owns: [apps/kids/e2e/]
---

# M13-TA Gate: scenes and Nunu in lessons

## Goal
Prove that every lesson still works and fits, now with a scene.

## Before the run
- `all-lessons.spec.ts`: all 83 lessons with their scene; no answer cut off, card never covered by Nunu or a friend, at phone, phone sideways, iPad and desktop size.
- New `scene.spec.ts`: Language shows the forest, Math the sea; still before an answer and again 5 s after it; Next during the celebration; offline after the first visit; blocked scene files → plain lesson; reduced motion → nothing moves.
- `a11y.spec.ts`: axe on a lesson with each scene. `perf.spec.ts`: lesson with a scene on the 3G profile.
- Never weaken a check.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm test` | all pass |
| 2 | `pnpm --filter @dreamylearn/content validate` | no error |
| 3 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 4 | `pnpm --filter kids e2e` | all pass |
| 5 | 3G test alone | first visit ≤ 3 s, repeat visit ≤ 1 s |
| 6 | Celebration in Chrome with 4× slower CPU | no long task over 100 ms |
| 7 | `pnpm --filter kids e2e:stack` (needs Docker) | all pass |
| 8 | `ux-review` skill on lessons with both scenes, EN and VI | checklist clean |

## Report
