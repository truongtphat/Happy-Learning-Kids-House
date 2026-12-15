---
category: delivery
title: "M0-10 Git hooks"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 07-engineering/coding-standards.md
id: M0-10
milestone: M0
wave: 4
depends_on: [M0-01, M0-02]
model: haiku
owns: [lefthook.yml, package.json]
---

# M0-10 Git hooks

## Goal
Fast pre-commit checks on staged files only, so formatting and lint errors are caught before CI.

## Context (read only these)
- Root `package.json` (from M0-01)
- `docs/07-engineering/coding-standards.md` §7

## Steps
1. Add `lefthook` as a root devDependency and a `prepare` script: `lefthook install`.
2. `lefthook.yml`, `pre-commit` running in parallel:
   - `prettier --write {staged_files}` for `*.{ts,tsx,js,json,md,css,yml}` (with `stage_fixed: true`)
   - `eslint --fix {staged_files}` for `*.{ts,tsx,js}` (with `stage_fixed: true`)
   - `dotnet format api/DreamyLearn.slnx --include {staged_files}` for `*.cs` (with `stage_fixed: true`)
   - `python .claude/skills/project-docs/scripts/check_docs.py` when `docs/**/*.md` is staged
   - **Secret scan on every commit:** `gitleaks git --pre-commit --staged --redact --no-banner` (check the current gitleaks CLI syntax). If gitleaks is not installed, the hook must **fail with install instructions** (`winget install gitleaks` / `brew install gitleaks`), not skip silently.
3. Keep hooks fast: no tests in pre-commit.

## Acceptance criteria
- [ ] `pnpm install` installs the hooks
- [ ] Committing a badly formatted `.ts` file auto-formats it
- [ ] Committing a doc with a broken link is blocked with the checker's message
- [ ] Committing a throwaway file containing a fake key (e.g. `AKIA` + 16 capital letters) is blocked; delete the file afterwards
- [ ] `pnpm lint` and `pnpm format:check` exit 0

## Out of scope
- CI (M0-09).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
