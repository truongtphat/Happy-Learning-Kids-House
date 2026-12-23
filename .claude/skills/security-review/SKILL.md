---
name: security-review
description: Run DreamyLearn's security review. Scan for leaked secrets and vulnerable dependencies, and review new code against the security policy and OWASP ASVS L1. Use at the end of every milestone (its "Security review" task card), before any deploy or public release, when auth/upload/API code changes, or whenever the user mentions security, secrets, keys or vulnerabilities.
---

# Security review

Policy and checklist: `docs/05-policies/security.md` (§2 rules, §4 review steps). Read §2 and §4 before reviewing.

1. **Scan:** `python .claude/skills/security-review/scripts/security_scan.py`. It runs the available scanners (gitleaks or a fallback secret-pattern scan over files and full history, tracked secret files, `pnpm audit`, `dotnet` vulnerable packages) and prints only findings.
2. **Scope the change:** `git diff --stat <previous milestone tag or main>...HEAD`. Review only what changed this milestone: endpoints, auth/authorization, input validation, uploads, headers/CSP, CORS, logging, new dependencies, new child data.
3. **Check each area** against `security.md` §2. For any web/API change, also check the matching OWASP ASVS L1 items (auth, session, access control, validation, error handling).
   For API changes also add each new address to `EndpointMatrixTests`, build attack tests on `api/tests/DreamyLearn.Api.Tests/Security/Attack.cs`, mark them `[Trait(Attack.Number, "A3")]`, and run `python .claude/skills/security-review/scripts/check_attack_tests.py` (`--strict` at the attack gate: nothing may wait).
4. **Classify findings:** critical / high / medium / low. **Critical and high must be fixed before the milestone closes.** Fix small ones directly; create task cards for bigger ones.
5. **Record:** add a row to the *Security review log* in `docs/05-policies/security.md` (milestone, date, result, open findings) and a short report in the task card.

## If a secret is found
Stop. Tell the user right away: **the secret must be rotated** (revoked and replaced) at its provider. Then remove it from the code, move it to `.env` or GitHub secrets, and clean the git history. Never paste the secret's value into chat, docs or commits; redact it.
