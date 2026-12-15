---
category: delivery
title: "M0-TB Feature B tests: lesson schema, UI package, seed"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/execution-model.md
id: M0-TB
milestone: M0
feature: M0-FB
type: test
wave: 4
depends_on: [M0-03, M0-04, M0-08]
model: haiku
owns: []
---

# M0-TB Feature B tests: lesson schema, UI package, seed

## Preconditions
Repo root, branch `milestone/m0`, `pnpm install` done.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter @dreamylearn/lesson-schema test` | all pass, **≥ 8 tests** |
| 2 | `pnpm --filter @dreamylearn/lesson-schema typecheck && pnpm --filter @dreamylearn/lesson-schema build` | exit 0; `packages/lesson-schema/dist/lesson-pack.schema.json` exists and is valid JSON |
| 3 | `pnpm --filter @dreamylearn/ui test` | all pass, **≥ 6 tests** |
| 4 | `pnpm --filter @dreamylearn/ui typecheck` | exit 0 |
| 5 | `pnpm --filter @dreamylearn/content validate` | prints `OK: 1 lessons valid` |
| 6 | Copy `content/seed/lang-alpha-01` to `content/seed/zz-broken`, set every `"correct": true` in its `lesson.json` to `false`, run `pnpm --filter @dreamylearn/content validate`, then **delete `content/seed/zz-broken`** | exit 1 and the output mentions `exactly one correct choice`; folder deleted afterwards |
| 7 | `grep -cE "^\s*--color-" packages/ui/src/theme.css` | prints `18` (only the documented palette) |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | PASS | 8 tests passed (lesson-schema) |
| 2 | PASS | typecheck exit 0; build wrote `dist/lesson-pack.schema.json`, valid JSON |
| 3 | PASS | 6 tests passed (ui) |
| 4 | PASS | typecheck exit 0 |
| 5 | PASS | `OK: 1 lessons valid` |
| 6 | PASS | exit 1; `exactly one correct choice` reported for activities 0, 1, 2; `zz-broken` deleted |
| 7 | PASS | prints `18` |

**Failure details:** none.

Test runners **never change code or config**: only run, observe, report.
