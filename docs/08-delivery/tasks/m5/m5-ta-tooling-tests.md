---
category: delivery
title: "M5-TA Feature B tests: image picker and art tooling"
status: done
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-TA
milestone: M5
feature: M5-FB
type: test
wave: 4
depends_on: [M5-08, M5-09, M5-14]
model: haiku
owns: []
---

# M5-TA Feature B tests: image picker and art tooling

## Preconditions
Repo root, branch `milestone/m5`, every card in `depends_on` merged.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm typecheck` | exit 0 |
| 3 | `pnpm --filter admin test` | all pass |
| 4 | `pnpm --filter @dreamylearn/content test` | all pass |
| 5 | `pnpm --filter @dreamylearn/content art-needs` | prints a table ending in `pictures needed in` |
| 6 | `pnpm --filter @dreamylearn/content apply-art` | `applied 0 images in 0 lessons` |
| 7 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 8 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |
| 9 | `git status --porcelain` | empty |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1–9 | PASS | run by the orchestrator: typecheck ok, admin 132 tests, content 27 tests, art-needs lists 39 pictures in 19 lessons, apply-art applies 0 with no changes, lint 0 errors, format ok, security scan 4/4 |

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
