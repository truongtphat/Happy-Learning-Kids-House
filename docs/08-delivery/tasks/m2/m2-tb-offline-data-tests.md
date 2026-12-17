---
category: delivery
title: "M2-TB Feature B tests: offline data layer and art"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-TB
milestone: M2
feature: M2-FB
type: test
wave: 4
depends_on: [M2-03, M2-04, M2-05, M2-23]
model: haiku
owns: []
---

# M2-TB Feature B tests: offline data layer and art

## Preconditions
Repo root, branch `milestone/m2`, every card in `depends_on` merged.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter kids exec vitest run src/features/packs src/features/audio/use-audio.test.ts src/features/progress src/shared/ui` | all pass, **≥ 32 tests** |
| 3 | `pnpm --filter @dreamylearn/image-pipeline test` | all pass, **≥ 13 tests** |
| 4 | `pnpm --filter kids typecheck` | exit 0 |
| 5 | `pnpm --filter kids build` | exit 0; `apps/kids/dist/sw.js` contains `dl-art-v1` |
| 6 | `pnpm --filter kids size` | passes (≤ 150 KB); write the size in Notes |
| 7 | `git status --porcelain` | no output |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | PASS | Install done, exit 0 |
| 2 | PASS | 7 files, 32 tests passed (>= 32) |
| 3 | PASS | 3 files, 13 tests passed (>= 13) |
| 4 | PASS | tsc --noEmit exit 0 |
| 5 | PASS | Build exit 0; dist/sw.js contains dl-art-v1 |
| 6 | PASS | 121.61 kB gzipped (limit 150 kB) |
| 7 | PASS | No output |

**Failure details:** none (all rows PASS).

Test runners **never change code or config**: only run, observe, report.
