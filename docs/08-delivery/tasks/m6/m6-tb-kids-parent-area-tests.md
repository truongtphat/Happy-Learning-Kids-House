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
| 1 | PASS | `pnpm install --frozen-lockfile` exit 0 |
| 2 | PASS | `tsc --noEmit` exit 0 |
| 3 | PASS | 59 files, 235 tests passed (includes EN/VI locale parity) |
| 4 | PASS | `eslint .` 0 errors, 1 warning (`ItemPicture.tsx:6` react-refresh/only-export-components); `prettier --check` clean |
| 5 | PASS | build exit 0; PWA precache 44 entries |
| 6 | PASS | initial JS 126.18 kB gzipped (budget 150 kB) |
| 7 | FAIL | 63 passed, 4 failed, 110 skipped (6.2 min) |
| 8 | PASS | no missing keys; exit 1 only because of unused keys: `rewards.loadError`, `settings.deleteDone` |
| 9 | PASS | `OK: 4/4 scanners clean` (secret files, gitleaks, pnpm audit high+, dotnet vulnerable packages) |

## Failure details

Row 7 (`pnpm --filter kids e2e`), all in `e2e/all-lessons.spec.ts:45` (desktop project), same error in each:

```
1) [desktop] › all-lessons.spec.ts:45:7 › every catalog lesson › math-add-02 completes in en
2) [desktop] › all-lessons.spec.ts:45:7 › every catalog lesson › math-add-02 completes in vi
3) [desktop] › all-lessons.spec.ts:45:7 › every catalog lesson › math-sub-01 completes in en
4) [desktop] › all-lessons.spec.ts:45:7 › every catalog lesson › math-sub-01 completes in vi

Test timeout of 60000ms exceeded.
Error: locator.click: Test timeout of 60000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Next', exact: true })   (vi: 'Tiếp theo')
   at solve.ts:45
> 45 |   await button(language === 'vi' ? 'Tiếp theo' : 'Next').click();
```

The lessons get through "Check" and then never show a "Next" button. Failing lessons: `math-add-02`, `math-sub-01`. Other catalog lessons pass. Traces are under `apps/kids/test-results/`. Full run output: `C:/Users/Truon/AppData/Local/Temp/claude/s/228972443811/scratchpad/e2e.txt`.

Test runners **never change code or config**: only run, observe, report.
