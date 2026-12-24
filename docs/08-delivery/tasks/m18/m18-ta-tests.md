---
category: delivery
title: "M18-TA Gate: languages"
status: done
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

Run 2026-12-24 by the main agent on `c96243b`, compared with `origin/main` (`79e20ed`).

| # | Result |
|---|---|
| 1, 2 | exit 0 |
| 3 | 1,387 tests pass |
| 4 | 481 tests pass, run in three parts at once: about 1 minute instead of 3 |
| 5 | 83 lessons, 2 scenes |
| 6 | 350 files, all the same |
| 7 | 136.47 KB |
| 8 | 342 pass, 1 failed, 428 skipped on purpose (each runs on one screen size). **Failed:** `perf.spec.ts`, the forest celebration: 125 ms, allowed 100, with 4 tests at once. Repeated alone, 8 times each: at most 69 ms on this branch, 93 ms on `main`; all pass. Not caused by M18 |
| 9 | kids 14 of 14; Studio 6 of 6, 2 skipped on purpose |
| 10 | same as `main` |
| 11 | empty |

**Suggestion, not done:** run `perf.spec.ts` alone with one worker, because it measures the computer as much as the app when other tests run beside it.
