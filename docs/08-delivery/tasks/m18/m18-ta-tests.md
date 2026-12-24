---
category: delivery
title: "M18-TA Gate: languages"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-TA
milestone: M18
feature: M18-FC
type: test
wave: 7
depends_on: [M18-02, M18-03, M18-04, M18-05, M18-06, M18-07]
model: main
owns: [apps/kids/e2e/]
---

# M18-TA Gate: languages

## Goal
Prove that nothing changed for families and staff, in both languages.

## Before the run
- Docker is running.
- New `unknown-language.spec.ts`: the catalog answers with one additional French level and one French sound file → map, islands and a lesson work.
- Never weaken a check.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | exit 0 |
| 3 | `pnpm test` | all pass |
| 4 | `dotnet test api/DreamyLearn.slnx` | all pass |
| 5 | `pnpm --filter @dreamylearn/content validate` | 83 lessons, 2 scenes |
| 6 | Built packs compared with those of `main` | every file the same |
| 7 | `pnpm --filter kids build`, then `size` | ≤ 137 KB |
| 8 | `pnpm --filter kids e2e` | all pass |
| 9 | `pnpm --filter kids e2e:stack`, `pnpm --filter admin e2e:stack` | all pass |
| 10 | `python .claude/skills/i18n-check/scripts/i18n_check.py` | same as on `main` |
| 11 | `git diff main --stat -- packages/api-client content/seed content/catalog.json api/src/DreamyLearn.Api/Migrations` | empty |

## Report
