---
category: delivery
title: "M0-09 CI pipeline"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 05-policies/security.md
id: M0-09
milestone: M0
feature: M0-FD
type: build
wave: 4
depends_on: [M0-02, M0-03, M0-04, M0-05, M0-06, M0-07, M0-08]
model: haiku
owns: [.github/]
---

# M0-09 CI pipeline

## Goal
GitHub Actions runs every check (including all tests) on each push and PR, so tests run automatically for every change without spending agent tokens.

## Files
| File | Purpose |
|---|---|
| `.github/workflows/ci.yml` | web, api, docs, security jobs |
| `.github/workflows/codeql.yml` | CodeQL static analysis |
| `.github/dependabot.yml` | Weekly dependency updates |
| `.github/pull_request_template.md` | Short PR checklist |

## Steps
1. **`.github/workflows/ci.yml`**
```yaml
name: CI
on:
  push:
  pull_request:
permissions:
  contents: read
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true
jobs:
  web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm format:check
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build
      - run: pnpm --filter kids size
      - run: pnpm --filter @dreamylearn/content validate
  api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with: { dotnet-version: 10.0.x }
      - run: dotnet format api/DreamyLearn.slnx --verify-no-changes
      - run: dotnet build api/DreamyLearn.slnx -c Release
      - run: dotnet test api/DreamyLearn.slnx -c Release --no-build
  docs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: '3.12' }
      - run: python .claude/skills/project-docs/scripts/check_docs.py
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm audit --audit-level high
      - uses: actions/setup-dotnet@v4
        with: { dotnet-version: 10.0.x }
      - name: Fail on vulnerable NuGet packages
        run: |
          dotnet list api/DreamyLearn.slnx package --vulnerable --include-transitive | tee nuget-audit.txt
          ! grep -q "has the following vulnerable packages" nuget-audit.txt
```
2. **`.github/workflows/codeql.yml`**: on `push` to `main`, `pull_request`, and `schedule: - cron: '0 3 * * 1'`; `permissions: { contents: read, security-events: write }`; matrix `language: [javascript-typescript, csharp]`; steps: `actions/checkout@v4`, `github/codeql-action/init@v3` (with `languages: ${{ matrix.language }}`, `build-mode: none` for JS; `autobuild` for csharp), `github/codeql-action/autobuild@v3` only when `matrix.language == 'csharp'`, `github/codeql-action/analyze@v3`.
3. **`.github/dependabot.yml`**: `version: 2`, updates for `npm` (directory `/`), `nuget` (directory `/api`), `github-actions` (directory `/`), each `schedule: { interval: weekly }`.
4. **`.github/pull_request_template.md`**: 6 checkboxes: tests added/updated · no secrets or personal data · docs updated if a decision changed · UI checked on phone/iPad/desktop · no hard-coded strings or colors · bundle within budget.

## Tests to write
None. Gate M0-TD runs the CI commands locally.

## Static checks (all must pass)
- `python -c "import yaml,sys; [yaml.safe_load(open(f)) for f in sys.argv[1:]]" .github/workflows/ci.yml .github/workflows/codeql.yml .github/dependabot.yml` → exit 0 (if PyYAML is missing, `pip install pyyaml` first)
- `grep -rn "secrets\." .github | grep -v GITHUB_TOKEN` → no output

## Out of scope
Deployment workflows (M3-11).

## Report (filled in by the sub-agent)
- **Summary:** Added the CI workflow (web, api, docs, security jobs), CodeQL workflow, Dependabot config and PR template, exactly as the card specifies.
- **Files changed:** `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/dependabot.yml`, `.github/pull_request_template.md`.
- **Static checks + results:** YAML parse of the three YAML files: pass (exit 0). `grep -rn "secrets\." .github | grep -v GITHUB_TOKEN`: pass (no output).
- **Deviations from the card:** CodeQL `build-mode` is set with an expression (`csharp` → `autobuild`, otherwise `none`) in `init`, which gives the same result as the card's per-language rule.
- **Notes for the next agent:** Tests were not run (per the card). The `security` job uses `pnpm audit` and a NuGet vulnerability grep. Both run only in CI.
