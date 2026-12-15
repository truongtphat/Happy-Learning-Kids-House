---
category: delivery
title: "M0-09 CI pipeline"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 07-engineering/coding-standards.md
id: M0-09
milestone: M0
wave: 4
depends_on: [M0-02, M0-03, M0-04, M0-05, M0-06, M0-07, M0-08]
model: sonnet
owns: [.github/]
---

# M0-09 CI pipeline

## Goal
GitHub Actions runs every check on each push and pull request, so a red build blocks merging. The repo is `github.com/truongtphat/Happy-Learning-Kids-House`.

## Context (read only these)
- `docs/07-engineering/coding-standards.md` §7 (tooling)
- Root `package.json` scripts (M0-01), `apps/kids/package.json` (`size` script), `api/DreamyLearn.slnx`

## Steps
1. `.github/workflows/ci.yml`, triggered on `push` and `pull_request`, with four parallel jobs on `ubuntu-latest`:
   - **web:** `pnpm/action-setup` (version from `packageManager`), `actions/setup-node` (from `.nvmrc`, pnpm cache) → `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm format:check` → `pnpm typecheck` → `pnpm test` → `pnpm build` → `pnpm --filter kids size` → `pnpm --filter content validate`.
   - **api:** `actions/setup-dotnet` (10.0.x) → `dotnet restore` → `dotnet format --verify-no-changes` → `dotnet build -c Release` → `dotnet test -c Release`.
   - **docs:** `actions/setup-python` (3.12) → `python .claude/skills/project-docs/scripts/check_docs.py`.
   - **security:** `actions/checkout` with `fetch-depth: 0` → `gitleaks/gitleaks-action@v2` (full history) → `pnpm audit --audit-level high` → `dotnet list api/DreamyLearn.slnx package --vulnerable --include-transitive` (fail if any are listed).
   Add `pnpm audit` and the dotnet check here, not in the web/api jobs, so security failures are easy to spot.
1b. `.github/workflows/codeql.yml`: CodeQL for `javascript-typescript` and `csharp`, on push to `main`, on PRs and weekly.
1c. `.github/dependabot.yml`: weekly updates for `npm` (root), `nuget` (`/api`) and `github-actions`.
1d. Workflow hygiene: `permissions: contents: read` at the top (least privilege); pin actions to major versions; never print secrets; use no secrets in M0 at all.
2. `concurrency` group per branch, with in-progress runs cancelled.
3. `.github/pull_request_template.md`: checklist from `docs/07-engineering/coding-standards.md` §8 (short).

## Acceptance criteria
- [ ] Every command in the workflow passes locally, run in the same order
- [ ] Workflow YAML is valid (`actionlint` if available, otherwise careful review)
- [ ] After the orchestrator pushes, all 4 CI jobs and CodeQL are green on GitHub
- [ ] No secret values appear anywhere in `.github/` (only `${{ secrets.* }}` references, none needed yet)

## Out of scope
- Deployment workflows (M3-11).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
