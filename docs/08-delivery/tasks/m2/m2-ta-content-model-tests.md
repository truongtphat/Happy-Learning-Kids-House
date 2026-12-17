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
| 1 | PASS | pnpm install --frozen-lockfile completed ("Done in 37.7s") |
| 2 | PASS | 39 passed (39), 4 files |
| 3 | PASS | tsc --noEmit exit 0 |
| 4 | PASS | OK: wrote dist/lesson-pack.schema.json |
| 5 | PASS | 16 passed (16), 3 files |
| 6 | PASS | OK: 6 lessons valid, catalog valid |
| 7 | PASS | 6 passed (6), 1 file |
| 8 | PASS | tsc --noEmit exit 0 |
| 9 | PASS | OK: built 6 lesson packs (13 files); apps/kids/public/packs/catalog.json exists |
| 10 | PASS | no output |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | PASS | pnpm install --frozen-lockfile completed ("Done in 37.7s") |
| 2 | PASS | 39 passed (39), 4 files |
| 3 | PASS | tsc --noEmit exit 0 |
| 4 | PASS | OK: wrote dist/lesson-pack.schema.json |
| 5 | PASS | 16 passed (16), 3 files |
| 6 | PASS | OK: 6 lessons valid, catalog valid |
| 7 | PASS | 6 passed (6), 1 file |
| 8 | PASS | tsc --noEmit exit 0 |
| 9 | PASS | OK: built 6 lesson packs (13 files); apps/kids/public/packs/catalog.json exists |
| 10 | PASS | no output |

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
