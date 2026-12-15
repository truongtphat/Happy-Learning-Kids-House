---
category: delivery
title: "M1-TA Feature A tests: contrast check and image pipeline"
status: in-progress
updated: 2026-12-16
related:
  - 08-delivery/execution-model.md
id: M1-TA
milestone: M1
feature: M1-FA
type: test
wave: 2
depends_on: [M1-04, M1-05]
model: haiku
owns: []
---

# M1-TA Feature A tests: contrast check and image pipeline

## Preconditions
Repo root, branch `milestone/m1`, `pnpm install` done.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter @dreamylearn/ui test` | all pass, **≥ 15 tests** (6 Button + 9 contrast; more if M1-09 is merged) |
| 2 | `pnpm --filter @dreamylearn/ui contrast` | prints `All 17 pairs pass`, exit 0 |
| 3 | `pnpm --filter @dreamylearn/ui typecheck` | exit 0 |
| 4 | `pnpm --filter @dreamylearn/image-pipeline test` | all pass, **≥ 10 tests** |
| 5 | `pnpm --filter @dreamylearn/image-pipeline typecheck` | exit 0 |
| 6 | Make a scratch folder **outside the repo** (e.g. `$TEMP/dl-img-in`) holding a copy of `docs/02-brand/assets/nunu-character-sheet-v1.png`, then `pnpm --filter @dreamylearn/image-pipeline images <that folder> <$TEMP/dl-img-out>`; then delete both scratch folders | prints `Processed 1 images`; out folder has `images.json` + 6 files (`.avif`/`.webp`); every `.webp` is smaller than the source PNG |
| 7 | `git status --porcelain` | no output (the run left nothing in the repo) |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | PASS | ui `vitest run`: 7 files, 29 tests passed (≥ 15 required) |
| 2 | PASS | ui `contrast`: `All 17 pairs pass`, exit 0 |
| 3 | PASS | ui `tsc --noEmit`: exit 0 |
| 4 | PASS | image-pipeline `vitest run`: 2 files, 10 tests passed (≥ 10 required) |
| 5 | PASS | image-pipeline `tsc --noEmit`: exit 0 |
| 6 | PASS | `Processed 1 images`; out folder had `images.json` + 6 files (avif/webp at 480, 960, 1536). Source PNG 1,849,153 B; webp 17,996 / 43,792 / 85,262 B (all smaller). Scratch folders deleted. |
| 7 | PASS | `git status --porcelain` empty |

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
