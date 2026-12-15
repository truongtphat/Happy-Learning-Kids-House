---
category: delivery
title: "M0-12 Security review"
status: todo
updated: 2026-12-15
related:
  - 05-policies/security.md
  - 08-delivery/roadmap-tasks.md
id: M0-12
milestone: M0
wave: 5
depends_on: [M0-01, M0-02, M0-03, M0-04, M0-05, M0-06, M0-07, M0-08, M0-09, M0-10]
model: opus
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
- [ ] `python .claude/skills/security-review/scripts/security_scan.py` prints `OK`
- [ ] No critical/high findings open
- [ ] Review row added to the log in `docs/05-policies/security.md`

## Report (filled in by the reviewer)
- **Summary:**
- **Findings (severity → status):**
- **User actions requested:**
