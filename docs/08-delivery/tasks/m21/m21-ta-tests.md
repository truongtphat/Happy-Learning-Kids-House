---
category: delivery
title: "M21-TA Gate: question formats"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-TA
milestone: M21
feature: M21-FC
type: test
wave: 9
depends_on: [M21-07, M21-08]
model: main
owns: [apps/kids/e2e-stack/, apps/admin/e2e-stack/]
---

# M21-TA Gate: question formats

## Goal
Every format from the Studio to the child's progress, and nothing else changed.

## Before the run
- Docker is running.
- The [lesson journey](../../../04-architecture/lesson-journey.md) test of M20-TA uses a lesson with all four new formats.
- Never weaken a check. Rows that do not depend on each other run at the same time.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | exit 0 |
| 3 | `pnpm test` | all pass |
| 4 | `dotnet test --solution api/DreamyLearn.slnx` | all pass |
| 5 | `pnpm --filter @dreamylearn/content validate` | 83 lessons, 2 scenes |
| 6 | `pnpm --filter kids build`, then `size` | ≤ 138 KB |
| 7 | `pnpm --filter kids e2e` | all pass, all 83 lessons in both languages |
| 8 | `pnpm --filter kids e2e:stack`, `pnpm --filter admin e2e:stack` | all pass |
| 9 | `git diff main --stat -- api/src/DreamyLearn.Api/Data packages/api-client` | **empty: database and API answers unchanged** |
| 10 | `i18n_check.py`, `check_tech_docs.py`, `check_docs.py` | OK |

## Report
