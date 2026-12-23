---
category: delivery
title: "M11-TA Gate: grade 1 content"
status: done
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

## Report

Passed 2026-12-23.

| # | Result |
|---|---|
| 1 | 83 lessons valid, content 386 pass |
| 2 | UI 49, kids 434 pass; lint and types clean |
| 3 | API 384 pass |
| 4 | Kids initial JS 134.23 kB of 150 |
| 5 | All 83 lessons in EN and VI: 166 pass. All kids browser tests pass on GitHub |
| 6 | 4 pass with the real API, which serves 83 lessons, 24 of them in the three Vietnamese levels |

Found and fixed by this gate: words that only just fit broke in the middle on GitHub's Linux machine, which rounds letter widths up, but not on Windows. Answers are slightly smaller, and the layout test now keeps a margin on every system.

Note for the next run: start the stack first ([run-local](../../../../.claude/skills/run-local/SKILL.md)); command 6 does not do it.
