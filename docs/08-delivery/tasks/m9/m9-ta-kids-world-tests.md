---
category: delivery
title: "M9-TA Gate: kids world and parent area"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-TA
milestone: M9
feature: M9-FA
type: test
wave: 4
depends_on: [M9-03, M9-04, M9-05, M9-06]
model: main
owns: [apps/kids/e2e/, apps/kids/e2e-stack/]
---

# M9-TA Gate: kids world and parent area

## Goal
Prove the new screens work everywhere, by touch, keyboard and screen reader.

## Before the run
- Remove the texts listed as unused in M9-01.
- Update `journey.spec.ts`, `a11y.spec.ts`, `perf.spec.ts` and the stack tests for the new screens. Never weaken a check.
- Add `e2e/world.spec.ts`: at 375×667, 390×844, 820×1180, 1180×820 and 1366×768, in EN and VI: every island can be reached and tapped; islands and stones open by keyboard; touch areas are ≥ 56 px and ≥ 12 px apart; the bottom bar is always visible; no page scrolls sideways except the map itself.
- Run independent parts at the same time where the computer allows it. Run the 3G test alone.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter @dreamylearn/ui test` and `contrast` | all pass |
| 2 | `pnpm --filter kids test`, `pnpm --filter admin test` | all pass |
| 3 | i18n check (`i18n-check` skill) | no missing or unused keys |
| 4 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 5 | `pnpm --filter kids e2e` | all pass, including axe |
| 6 | 3G test alone | first visit ≤ 3 s, repeat visit ≤ 1 s |
| 7 | `pnpm --filter kids e2e:stack` (needs Docker) | all pass |
| 8 | `ux-review` skill on every changed screen | checklist clean |

## Report
ALL PASS, 2026-12-23.

| # | Result |
|---|---|
| 1 | PASS: 34 tests, 19 contrast pairs |
| 2 | PASS: kids 410, admin 132 |
| 3 | PASS: 270 keys, EN and VI match. Removed `map.artLabel`, `rewards.open`, `rewards.locked`, `rewards.syncNote`, `dashboard.tries` |
| 4 | PASS: 132.6 kB |
| 5 | PASS: 175 passed; 164 skipped on purpose (`world` and `all-lessons` run on one project only) |
| 6 | PASS: first visit 2436 ms, repeat visit 245 ms |
| 7 | PASS: 4 tests against the real API (sign-up, child, progress, time limit; opening a device, ending access, renewing with the PIN), desktop and phone |
| 8 | PASS: checklist clean, with the screenshots taken for each build card |

New: `e2e/world.spec.ts` (30 tests), and axe on the break screen in `a11y.spec.ts`. The journey, performance and stack tests needed no changes in this gate. The API tests pass as well (373).
