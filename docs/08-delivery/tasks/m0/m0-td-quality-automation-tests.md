---
category: delivery
title: "M0-TD Feature D tests: CI commands and git hooks"
status: done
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
| 1 | PASS | lint, format:check, typecheck, test (kids 4, admin 3, ui 6, lesson-schema 8 tests), build, kids size 117.06 kB gzipped (limit 150 kB), content validate "OK: 1 lessons valid" |
| 2 | PASS | dotnet format --verify-no-changes, build Release (0 warnings, 0 errors), test Release (1 passed) |
| 3 | PASS | check_docs.py: "OK: 44 docs valid" |
| 4 | PASS | pnpm audit --audit-level high exit 0 (6 vulnerabilities reported: 4 moderate, 2 high, all listed as ignored) |
| 5 | PASS | no vulnerable NuGet packages for DreamyLearn.Api or DreamyLearn.Api.Tests |
| 6 | PASS | commit succeeded; prettier reformatted file to `export const x = { a: 1 };` |
| 7 | FAIL | commit NOT blocked: lefthook `docs` job skipped ("no matching staged files") for staged `docs/README.md`; `check_docs.py` run directly reports `README.md: broken link: missing-doc.md`. The throwaway commit was reset; `docs/README.md` restored |
| 8 | PASS | commit blocked by gitleaks secrets hook ("leaks found: 1"); file deleted, `git reset` done |
| 9 | PASS | tmp/hook-tests deleted; back on worktree branch `worktree-agent-a08865c15c2ee6f8c` (milestone/m0 is checked out elsewhere), git status clean |

Environment note: rows 6–8 needed `gitleaks` on PATH for the lefthook `secrets` job; without it every commit is blocked with "gitleaks is required for commits" (a false block, not a leak).

**Failure details:**

Row 7 (commit not blocked):
```
$ git add docs/README.md && git commit -m "test"
│ secrets  ✓ (no leaks found)
○ docs   · no matching staged files
[tmp/hook-tests 16caafa] test
 1 file changed, 1 insertion(+)
$ python .claude/skills/project-docs/scripts/check_docs.py
README.md: broken link: missing-doc.md
```
Likely cause: the lefthook `docs` glob `{docs/**/*.md,.claude/skills/**/*.md}` does not match staged `docs/README.md`.

Test runners **never change code or config**: only run, observe, report.

**Orchestrator follow-up (2026-12-15):** #7 failed because the lefthook `docs` glob `docs/**/*.md` doesn't match top-level files such as `docs/README.md`. Changed it to `*.md` (the check scans every doc anyway). Rerun of #7: commit blocked with `broken link: missing-doc.md`. Gate passed.
