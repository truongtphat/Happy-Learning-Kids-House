---
category: delivery
title: "M10-TA Gate: Studio"
status: in-progress
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-TA
milestone: M10
feature: M10-FC
type: test
wave: 5
depends_on: [M10-03, M10-04, M10-05, M10-06, M10-07]
model: main
owns: [apps/admin/e2e-stack/, apps/kids/e2e/]
---

# M10-TA Gate: Studio

## Goal
Prove the whole path from draft to published lesson against the real API.

## Before the run
- Extend `staff.spec.ts`: an author edits a draft, sees the change in the live preview, fixes a check and sends it; a second person reviews and publishes; Home and the list show the new state. The start script then also needs an author account.
- Add an axe check for every Studio screen, EN and VI, at 1366×768, 1180×820 and 375×667.
- Test the built kids app with its real headers: the Studio can embed `/preview`, another address cannot, and no other page can be embedded, also after the service worker is installed.
- Remove texts that are no longer used. Never weaken a check. Run independent parts at the same time where the computer allows it.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `dotnet test api/DreamyLearn.slnx` (needs Docker) | all pass |
| 2 | `pnpm --filter @dreamylearn/ui test` and `contrast` | all pass |
| 3 | `pnpm --filter admin test`, `pnpm --filter kids test` | all pass |
| 4 | i18n check, kids and Studio | EN and VI match, none unused |
| 5 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 6 | `pnpm --filter kids e2e` | all pass |
| 7 | `pnpm --filter admin e2e:stack`, `pnpm --filter kids e2e:stack` (need Docker) | all pass |
| 8 | `ux-review` skill on every changed screen | checklist clean |

## Report
