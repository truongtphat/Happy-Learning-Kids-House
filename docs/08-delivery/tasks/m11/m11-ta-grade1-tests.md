---
category: delivery
title: "M11-TA Gate: grade 1 content"
status: todo
updated: 2026-12-23
related:
  - 03-content/grade-1-outline.md
  - 08-delivery/roadmap-tasks.md
id: M11-TA
milestone: M11
feature: M11-FC
type: test
wave: 4
depends_on: [M11-01, M11-02, M11-03]
model: main
owns: [apps/kids/e2e/]
---

# M11-TA Gate: grade 1 content

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter @dreamylearn/content validate`, `test` | all pass |
| 2 | `pnpm test`, `pnpm lint`, `pnpm typecheck` | all pass |
| 3 | `dotnet test api/DreamyLearn.slnx` (needs Docker) | all pass |
| 4 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 5 | `pnpm --filter kids e2e` | all pass |
| 6 | `pnpm --filter kids e2e:stack` (needs Docker) | all pass |
