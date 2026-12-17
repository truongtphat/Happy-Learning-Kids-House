---
category: delivery
title: "M4-TE Feature F tests: AI draft, preview and pack publish"
status: done
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M4-TE
milestone: M4
feature: M4-FF
type: test
wave: 10
depends_on: [M4-06, M4-07, M4-09]
model: haiku
owns: []
---

# M4-TE Feature F tests: AI draft, preview and pack publish

## Preconditions
Repo root, branch `milestone/m4`, every card in `depends_on` merged. Docker running (API integration tests).

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `dotnet build api/DreamyLearn.slnx` | 0 warnings, 0 errors |
| 3 | `dotnet test api/DreamyLearn.slnx` | all pass |
| 4 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 5 | `pnpm typecheck` and `pnpm test` | both pass |
| 6 | `pnpm build` and `pnpm --filter kids size` | exit 0; kids initial JS ≤ 150 KB |
| 7 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 8 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |
| 9 | `git status --porcelain` | empty |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | PASS | frozen lockfile |
| 2 | PASS | 0 warnings, 0 errors |
| 3 | PASS | 256 passed after 4 test fixes (see below) |
| 4 | PASS | exit 0 |
| 5 | PASS | typecheck ok; admin 125, kids 188, packages ok |
| 6 | PASS | kids initial JS 124.19 kB of 150 |
| 7 | PASS | lint 0 errors, format ok |
| 8 | PASS | 4/4 scanners clean |
| 9 | PASS | clean |

Test runners **never change code or config**: only run, observe, report.

## Failures found and fixed (by the orchestrator, test code only)
- `PublishFlowTests` posted to `/versions/transition` (no version number), which hit the author-only create route: 403. Now `1/transition`.
- Pack tests referenced `letter-a.webp` but media is stored as `{guid}.{ext}`: content must reference the stored name; tests now do.
- Manifest test lacked `lesson.json` in its input and expected a non-ordinal order.
