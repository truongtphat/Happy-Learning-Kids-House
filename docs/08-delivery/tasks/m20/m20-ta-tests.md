---
category: delivery
title: "M20-TA Gate: lessons with a language"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-TA
milestone: M20
feature: M20-FC
type: test
wave: 5
depends_on: [M20-01, M20-02, M20-03, M20-04, M20-05]
model: main
owns: [apps/kids/e2e-stack/, apps/admin/e2e-stack/]
---

# M20-TA Gate: lessons with a language

## Goal
From the form in the Studio to the child's map, in both languages, also offline.

## Before the run
- Docker is running.
- New stack journey `lesson-journey.spec.ts`, in the order of the [ten steps](../../../04-architecture/lesson-journey.md): an author creates a Tiếng Việt lesson and a Math lesson, a second person publishes them, a child plays both offline and the stars arrive after the sync, and the parent sees them.
- Today a published lesson does not reach the kids app ([gap](../../../04-architecture/infrastructure.md#built-and-planned)). For this journey the test setup serves the API's `packs/` folder as `/packs` of the kids app. Real hosting does it with R2 (M3-11).
- Never weaken a check. Rows that do not depend on each other run at the same time.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | exit 0 |
| 3 | `pnpm test` | all pass |
| 4 | `dotnet test --solution api/DreamyLearn.slnx` | all pass, with query plans and counts |
| 5 | `pnpm --filter @dreamylearn/content validate` | 83 lessons, 2 scenes |
| 6 | `pnpm --filter kids build`, then `size` | ≤ 138 KB |
| 7 | `pnpm --filter kids e2e` | all pass, all 83 lessons in both languages |
| 8 | `pnpm --filter kids e2e:stack`, `pnpm --filter admin e2e:stack` | all pass |
| 9 | `python .claude/skills/i18n-check/scripts/i18n_check.py` | OK |

## Report
