---
category: delivery
title: "M2-TA Feature A tests: content model and packs"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-TA
milestone: M2
feature: M2-FA
type: test
wave: 5
depends_on: [M2-01, M2-02, M2-15, M2-22, M2-25, M2-27]
model: haiku
owns: []
---

# M2-TA Feature A tests: content model and packs

## Preconditions
Repo root, branch `milestone/m2`, every card in `depends_on` merged.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter @dreamylearn/lesson-schema test` | all pass, **≥ 39 tests** |
| 3 | `pnpm --filter @dreamylearn/lesson-schema typecheck` | exit 0 |
| 4 | `pnpm --filter @dreamylearn/lesson-schema build` | prints `OK: wrote dist/lesson-pack.schema.json` |
| 5 | `pnpm --filter kids exec vitest run src/features/lesson-player/scoring.test.ts src/features/audio/voice-resolver.test.ts src/shared/i18n/localize.test.ts` | all pass, **≥ 16 tests** |
| 6 | `pnpm --filter @dreamylearn/content validate` | prints `OK: 6 lessons valid, catalog valid` |
| 7 | `pnpm --filter @dreamylearn/content test` | all pass, **≥ 6 tests** |
| 8 | `pnpm --filter @dreamylearn/content typecheck` | exit 0 |
| 9 | `pnpm --filter @dreamylearn/content build-packs` | prints `OK: built 6 lesson packs (13 files)`; `apps/kids/public/packs/catalog.json` exists |
| 10 | `git status --porcelain` | no output (generated packs are ignored) |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 |  |  |
| 2 |  |  |
| 3 |  |  |
| 4 |  |  |
| 5 |  |  |
| 6 |  |  |
| 7 |  |  |
| 8 |  |  |
| 9 |  |  |
| 10 |  |  |

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
