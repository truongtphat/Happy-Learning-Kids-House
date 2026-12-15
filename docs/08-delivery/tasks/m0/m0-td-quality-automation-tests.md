---
category: delivery
title: "M0-TD Feature D tests: CI commands and git hooks"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/execution-model.md
  - 05-policies/security.md
id: M0-TD
milestone: M0
feature: M0-FD
type: test
wave: 5
depends_on: [M0-09, M0-10, M0-TA, M0-TB, M0-TC]
model: haiku
owns: []
---

# M0-TD Feature D tests: CI commands and git hooks

## Preconditions
- Repo root, branch `milestone/m0`, `pnpm install` done (hooks installed).
- `gitleaks version` works. If not, mark test 8 `FAIL (gitleaks not installed)` and continue.
- Tests 6–8 create throwaway commits: run them on a temporary branch `tmp/hook-tests` created from `milestone/m0`, then delete it (`git checkout milestone/m0 && git branch -D tmp/hook-tests`).

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | Every `run:` line of the `web` job in `.github/workflows/ci.yml`, in order | each exits 0 |
| 2 | Every `run:` line of the `api` job | each exits 0 |
| 3 | `python .claude/skills/project-docs/scripts/check_docs.py` | prints `OK` |
| 4 | `pnpm audit --audit-level high` | exit 0 |
| 5 | `dotnet list api/DreamyLearn.slnx package --vulnerable --include-transitive` | does not contain `has the following vulnerable packages` |
| 6 | On `tmp/hook-tests`: create `tmp-format.ts` with `export const  x = {a:1}`, `git add`, `git commit -m "test"` | commit succeeds and the committed file is formatted (`export const x = { a: 1 };`) |
| 7 | Add a line `[x](missing-doc.md)` to `docs/README.md`, `git add`, `git commit -m "test"` | commit is **blocked** with `broken link`; then `git checkout -- docs/README.md` |
| 8 | Create `tmp-leak.txt` containing `aws_key = "AKIA` + `ABCDEFGHIJKLMNOP"` (one string, no space), `git add`, `git commit -m "test"` | commit is **blocked** by gitleaks; then delete the file and `git reset` |
| 9 | Clean up: `git checkout milestone/m0 && git branch -D tmp/hook-tests` | back on `milestone/m0`, `git status` clean |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).

Test runners **never change code or config**: only run, observe, report.
