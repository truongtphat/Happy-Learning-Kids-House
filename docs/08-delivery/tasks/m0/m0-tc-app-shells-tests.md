---
category: delivery
title: "M0-TC Feature C tests: kids and admin app shells"
status: done
updated: 2026-12-15
related:
  - 08-delivery/execution-model.md
  - 02-brand/ux-ui-guidelines.md
id: M0-TC
milestone: M0
feature: M0-FC
type: test
wave: 4
depends_on: [M0-06, M0-07]
model: haiku
owns: []
---

# M0-TC Feature C tests: kids and admin app shells

## Preconditions
Repo root, branch `milestone/m0`, `pnpm install` done.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm --filter kids test` | all pass, **≥ 4 tests** |
| 2 | `pnpm --filter kids build` | exit 0; `apps/kids/dist/sw.js` and `apps/kids/dist/manifest.webmanifest` exist |
| 3 | `pnpm --filter kids size` | within the 150 KB limit (report the measured size) |
| 4 | `pnpm --filter admin test` | all pass, **≥ 3 tests** |
| 5 | `pnpm --filter admin build` | exit 0 and **no** `apps/admin/dist/sw.js` |
| 6 | `grep -rEn "#[0-9a-fA-F]{6}\b" apps/kids/src apps/admin/src --include=*.tsx` | no output (no raw colors in components) |
| 7 | `grep -rn "viewport-fit=cover" apps/kids/index.html` | one match |

Visual checks (responsive layout at 375 / 820 / 1366 px, offline reload) are done by the orchestrator with the `ux-review` skill, not by this runner.

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|
| 1 | FAIL | 3 of 4 pass (1 failed, 1 test file failed); needs ≥ 4 passing |
| 2 | PASS | Built in 635 ms; `sw.js` and `manifest.webmanifest` exist |
| 3 | PASS | 117.06 kB gzipped (limit 150 kB) |
| 4 | PASS | 3 of 3 pass (2 files) |
| 5 | PASS | Build exit 0; no `apps/admin/dist/sw.js` |
| 6 | PASS | No raw hex colors in `.tsx` under `apps/kids/src` or `apps/admin/src` |
| 7 | PASS | One match in `apps/kids/index.html` (line 5) |

**Failure details:**

Row 1 `apps/kids/src/features/welcome/WelcomeScreen.test.tsx > WelcomeScreen > remembers the chosen language`:
```
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Tiếng Việt"
```
The screen rendered in Vietnamese (heading "Xin chào, nhà thám hiểm!") and shows a button named "English", not "Tiếng Việt". The test's expected button label does not match the rendered state. Test not changed (runner rule); needs fixing by the builder or the test author.

Test runners **never change code or config**: only run, observe, report.

**Orchestrator follow-up (2026-12-15):** #1 failed because the i18n singleton kept Vietnamese between tests. Fixed in `apps/{kids,admin}/vitest.setup.ts` (reset language before each test). Rerun: kids 4/4, admin 3/3 pass. Gate passed.
