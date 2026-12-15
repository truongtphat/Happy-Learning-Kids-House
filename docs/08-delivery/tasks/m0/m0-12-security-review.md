---
category: delivery
title: "M0-12 Security review"
status: done
updated: 2026-12-15
related:
  - 05-policies/security.md
  - 08-delivery/roadmap-tasks.md
id: M0-12
milestone: M0
feature: M0-REVIEW
type: review
wave: 6
depends_on: [M0-TA, M0-TB, M0-TC, M0-TD]
model: main
owns: [docs/05-policies/security.md]
---

# M0-12 Security review

## Goal
Confirm that the M0 foundations are secure by default before the milestone closes: no secrets, protective tooling active, no vulnerable dependencies.

## Context (read only these)
- `docs/05-policies/security.md` §1, §2, §4
- `.claude/skills/security-review/SKILL.md`

## Steps
1. Follow the `security-review` skill.
2. M0-specific checks:
   - `.gitignore` covers `.env`, `*.pem`, `*.key`, `*.pfx`, `secrets/`, `appsettings.*.local.json`; `.env.example` has placeholders only.
   - The gitleaks pre-commit hook blocks a staged fake key (test with a throwaway file, then delete it).
   - CI runs gitleaks, `pnpm audit`, the dotnet vulnerability check and CodeQL; Dependabot config is present.
   - The API container runs as non-root, and `docker-compose` doesn't expose Postgres beyond localhost.
   - No secrets in CI logs or workflow files (only `${{ secrets.* }}`).
3. Remind the user to enable GitHub **secret scanning + push protection** and **Dependabot alerts** in the repo settings (they can't be set from code).

## Acceptance criteria
- [x] `python .claude/skills/security-review/scripts/security_scan.py` prints `OK` (4/4 incl. gitleaks over full history)
- [x] No critical/high findings open
- [x] Review row added to the log in `docs/05-policies/security.md`

## Report (filled in by the reviewer)
- **Summary:** M0 is secure by default. Verified: gitleaks (files + full history) clean; pre-commit hook blocks a staged fake key (M0-TD #8); `.gitignore` covers `.env`, keys, `secrets/`, local appsettings; `.env.example` placeholders only; pnpm + NuGet audits clean (two documented false-positive GHSAs ignored); API container non-root, Postgres not published, API bound to 127.0.0.1 (M0-TA); CI uses only `GITHUB_TOKEN`, `contents: read`; CodeQL + Dependabot configured; API errors are ProblemDetails without stack traces; OpenAPI served in Development only. Fixed during M0: size-limit preset with 7 high advisories replaced; `content` package scoped.
- **Findings (severity → status):**
  - Low: `AllowedHosts: *` in appsettings → follow-up M3-14 hardening (set real hostnames).
  - Low: no security headers / CSP yet (no deployed app) → planned M2-19 (CSP) and M3-13 (headers, CORS).
  - Low: GitHub Actions pinned by tag, not commit SHA → follow-up M3-14; Dependabot watches `github-actions` meanwhile.
- **User actions requested:** enable GitHub secret scanning + push protection and Dependabot alerts (repo Settings → Code security) once the repo is pushed.
