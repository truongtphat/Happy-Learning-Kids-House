---
category: delivery
title: "M8-TA Gate: the new lesson"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-TA
milestone: M8
feature: M8-FB
type: test
wave: 5
depends_on: [M8-05, M8-06, M8-07]
model: main
owns: [apps/kids/e2e/]
---

# M8-TA Gate: the new lesson

## Goal
Prove the lesson works everywhere, and that no answer can be cut off again.

## Before the run
- Update `e2e/solve.ts` and `journey.spec.ts` for the new screens. Never weaken a check.
- Add to `all-lessons.spec.ts`: in every activity, all answers and the bottom bar are inside the window without scrolling, at 375×667, 390×844, 820×1180, 1180×820 and 1366×768, in EN and VI.
- Run independent parts at the same time where the computer allows it. Run the 3G test alone: it is close to its limit.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter @dreamylearn/ui test` and `contrast` | all pass |
| 2 | `pnpm --filter kids test` | all pass |
| 3 | `pnpm --filter admin test` | all pass (shared components changed) |
| 4 | i18n check (`i18n-check` skill) | no missing or unused keys |
| 5 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 6 | `pnpm --filter kids e2e` | all pass, including axe and the 3G test |
| 7 | `pnpm --filter kids e2e:stack` | all pass |
| 8 | `ux-review` skill on the lesson screens | checklist clean |

## Report
**ALL PASS**, 2026-12-22, after two fixes (see below).

| # | Result | Notes |
|---|---|---|
| 1 | Pass | ui 38 tests; 19 contrast pairs |
| 2 | Pass | kids 359 tests |
| 3 | Pass | admin 132 tests |
| 4 | Pass | 269 keys, EN and VI match |
| 5 | Pass | 131.69 kB of 150 |
| 6 | Pass | 139 passed, plus the 3 timing tests alone (first visit on 3G 2.5 s). 104 skipped on purpose: each lesson runs once per language and checks all five screen sizes itself |
| 7 | Pass | 4 journeys. Run before the last change to `ItemPicture` (parts of a group on their own line), which their lesson does not use |
| 8 | Pass | Looked at five activity screens, try again, right, leave and end at 375, 820, 1180 and 1366 px |

Found and fixed: groups of symbols did not fit in `math-compare-01` and `math-count-04` ([M8-05](m8-05-choice-and-counting.md)); the islands' accessible names on the map did not contain their visible text since M8-02 (WCAG 2.5.3).
