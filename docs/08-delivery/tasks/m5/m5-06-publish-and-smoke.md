---
category: delivery
title: "M5-06 Build packs and smoke-test every lesson"
status: done
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-06
milestone: M5
feature: M5-FD
type: test
wave: 6
depends_on: [M5-04, M5-05, M5-14, M5-15]
model: haiku
owns: []
---

# M5-06 Build packs and smoke-test every lesson

## Preconditions
Repo root, branch `milestone/m5`, every card in `depends_on` merged. Docker is **not** needed. Publishing to the live site waits for the deploy (M3-11); this gate proves the packs are ready.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `pnpm --filter @dreamylearn/content apply-art` | exit 0; `git status --porcelain` lists only `content/seed/**` files |
| 2b | `pnpm exec prettier --write content/seed` | exit 0 (apply-art writes plain JSON; this restores the repo's format) |
| 3 | `pnpm --filter @dreamylearn/content validate` | `OK: 26 lessons valid, catalog valid` |
| 4 | `pnpm --filter @dreamylearn/content test` | all pass |
| 5 | `pnpm --filter @dreamylearn/content build-packs` | `OK: built 26 lesson packs` |
| 6 | `node -e "const m=require('fs').readdirSync('apps/kids/public/packs').filter(d=>d!=='catalog.json').map(d=>require('fs').readdirSync('apps/kids/public/packs/'+d+'/v1').reduce((s,f)=>s+require('fs').statSync('apps/kids/public/packs/'+d+'/v1/'+f).size,0));console.log(Math.max(...m))"` | prints a number ≤ 819200 (800 KB per pack) |
| 7 | `pnpm --filter kids size` | initial JS ≤ 150 KB |
| 8 | `pnpm --filter kids exec playwright test all-lessons --project=desktop` (set `PLAYWRIGHT_CHANNEL=msedge` if Chromium is not installed) | every lesson passes in EN and VI |
| 9 | `pnpm --filter kids exec playwright test journey --project=phone` | all pass |
| 10 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 11 | `git status --porcelain` | only `content/seed/**` |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output. For step 8 name the lesson and activity that failed.

Test runners **never change code or config**: only run, observe, report. Step 2 changes content files by design (it is a tool run, report them).

## Run 2026-12-18 (Haiku test runner)
All steps PASS: install; apply-art (0, art already applied); prettier; validate (26 lessons, catalog valid); content tests 27; build-packs (26 packs, 108 files); largest pack 67 KB (limit 800 KB); kids initial JS 124.19 kB (limit 150); all-lessons e2e 52/52 (26 lessons in EN and VI); phone journey 4/4; lint (0 errors, 1 known warning in `ItemPicture.tsx`) and format; git clean except the untracked source sheets. Publishing to the live site waits for M3-11.
