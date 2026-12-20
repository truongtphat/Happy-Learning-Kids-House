---
category: delivery
title: "M6-TB Feature B tests: kids parent area, time limit, rewards, size budget"
status: in-progress
updated: 2026-12-20
related:
  - 08-delivery/execution-model.md
id: M6-TB
milestone: M6
feature: M6-FB
type: test
wave: 8
depends_on: [M6-13, M6-18, M6-16, M6-01, M6-02, M6-03, M6-17]
model: haiku
owns: []
---

# M6-TB Feature B tests: kids parent area, time limit, rewards, size budget

## Preconditions
Repo root, branch `milestone/m6`, every card in `depends_on` merged. Chromium for Playwright installed (`pnpm --filter kids exec playwright install chromium` once; report row 7 as `BLOCKED` if that fails).

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter kids typecheck` | exit 0 |
| 3 | `pnpm --filter kids test` | all pass (includes the EN/VI locale parity test) |
| 4 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 5 | `pnpm --filter kids build` | exit 0 |
| 6 | `pnpm --filter kids size` | exit 0; report the initial JS size (budget 150 KB gzipped) |
| 7 | `pnpm --filter kids e2e` | all pass (the lesson journeys still work with the time-limit and daily-play code) |
| 8 | `python .claude/skills/i18n-check/scripts/i18n_check.py` | no missing keys; report unused keys |
| 9 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |

## Report (fill in exactly this table, then the failure details with exact error text and test names)
| # | Result (PASS/FAIL/BLOCKED) | Notes |
|---|---|---|
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |
| 8 | | |
| 9 | | |

Test runners **never change code or config**: only run, observe, report.
