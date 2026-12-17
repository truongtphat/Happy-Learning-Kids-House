---
category: delivery
title: "M5-TB Feature C tests: polished lessons"
status: done
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-TB
milestone: M5
feature: M5-FC
type: test
wave: 4
depends_on: [M5-10, M5-11, M5-12, M5-13]
model: haiku
owns: []
---

# M5-TB Feature C tests: polished lessons

## Preconditions
Repo root, branch `milestone/m5`, every card in `depends_on` merged.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter @dreamylearn/content validate` | `OK: 26 lessons valid, catalog valid` |
| 3 | `pnpm --filter @dreamylearn/content test` | all pass (includes the seed coverage test) |
| 4 | `pnpm --filter @dreamylearn/content build-packs` | `OK: built 26 lesson packs` |
| 5 | `pnpm --filter kids test` | all pass |
| 6 | `pnpm --filter kids size` | kids initial JS ≤ 150 KB |
| 7 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 8 | `git status --porcelain` | only files owned by M5-10…M5-13 |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1–8 | PASS | run by the orchestrator: validate ok (26 lessons), content 27 tests, 26 packs built, kids 188 tests, kids initial JS 124.19 kB of 150, lint 0 errors, format ok |

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output.

Test runners **never change code or config**: only run, observe, report.
