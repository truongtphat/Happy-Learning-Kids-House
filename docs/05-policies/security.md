---
category: policies
title: "Security"
status: decided
updated: 2026-12-26
related:
  - 05-policies/child-safety-and-privacy.md
  - 04-architecture/hosting.md
  - 08-delivery/roadmap-tasks.md
---

# Security

**Security is a priority, not a final step.** DreamyLearn holds data about children and their parents, so it is built secure by default, checked automatically on every commit, and **reviewed at the end of every milestone**.

## 1. Secrets: never in GitHub
**No keys, passwords, tokens, connection strings, certificates or personal data are ever committed** (code, docs, tests, issues, PRs, CI logs).

| Secret | Where it lives |
|---|---|
| Local development values | `.env` (git-ignored). Only `.env.example` with fake placeholders is committed |
| CI values | GitHub Actions **encrypted secrets** (`${{ secrets.NAME }}`), never echoed in logs |
| Production (VPS) values | `.env` on the server only (`chmod 600`), or Docker secrets |
| Cloudflare Tunnel token, R2 keys, TTS/LLM/email API keys | Production `.env` + GitHub secrets for deploy jobs; scoped to the minimum permission |

**Automatic protection (several layers):**
1. `.gitignore` excludes `.env`, `*.pem`, `*.key`, `*.pfx`, `appsettings.*.local.json`, `secrets/`.
2. **gitleaks** runs in the pre-commit hook and blocks a commit that contains a secret.
3. **gitleaks** runs again in CI on every push and PR. `.gitleaks.toml` adds our own guest key (`dlk_…`) to its rules.
4. GitHub **secret scanning + push protection** is enabled in the repo settings (user action).

**If a secret is ever committed:** treat it as leaked. **Rotate it immediately** (deleting the commit is not enough, because it may already be cached), then clean the history, and record it in the security review.

## 2. Secure-by-default rules
| Area | Rule |
|---|---|
| **Auth** | Passwords hashed with ASP.NET Core Identity (PBKDF2) or Argon2. Short-lived JWT access tokens (≤ 15 min); refresh tokens rotated on each use, stored hashed, revocable. Refreshing swaps a token in one database step; a second use within 10 seconds (two tabs) is refused, a later one ends the session. Rate-limit login, register and reset per internet address, and password checks of a signed-in parent per account. Sign-in also has a limit per account, for unknown emails too: after 5 misses 1 minute, doubling up to 15; a device that already has a session of the account counts on its own, so nobody can lock the owner out. Token refresh has only the general limit, because the token cannot be guessed |
| **Second step** | Admins and reviewers sign in with password and authenticator code; giving rights needs a password of the last 10 minutes ([flow](../04-architecture/system-flows.md#second-step-for-staff)) |
| **Sign-in of AI tools** | Fixed list of tools, PKCE S256, exact way back, 15-minute tokens that open only `/mcp`; a token used twice ends the connection; access is checked at every call ([flow](../04-architecture/system-flows.md#an-ai-tool-connects)) |
| **Calls of AI tools** | Own database login without rights to family data, counted before they run, only tools of the person's areas; numbers without any content ([flow](../04-architecture/system-flows.md#an-ai-tool-calls)). A new table is closed for them until `McpLoginCommand.cs` names it, and a test asks for that decision |
| **Tokens in the browser** | Refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie. The access token is kept in memory, **never in `localStorage`** |
| **Authorization** | Every endpoint checks ownership: a parent can only reach their own children's data. Staff roles are read from the database at every call, never from the token. Deny by default. Every address has a decided rule per kind of person in `EndpointMatrixTests`; a new address without one fails the build |
| **Input** | Validate every request (schema/validators) and every lesson pack (`lesson-schema`). Parameterized queries only (EF Core) |
| **Output** | No `dangerouslySetInnerHTML` with user or CMS content. Escape everything |
| **HTTP** | HTTPS only (Cloudflare). Headers: CSP (no inline scripts, no third-party origins), HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'` (from M10 the kids `/preview` page alone allows the Studio's origin). CORS restricted to our own origins |
| **Uploads (CMS)** | Allowed types and size limits; re-encode images and audio; store on R2 with random keys; never execute or serve uploads as HTML |
| **AI features** | LLM output is untrusted: schema-validated and human-reviewed before publishing. Connected AI tools make drafts and proposals; only an admin publishes ([plan](ai-access-security.md)). Never send child data to an LLM |
| **Errors and logs** | No stack traces to clients. Never log passwords, tokens or child data beyond IDs |
| **Infrastructure** | The VPS has no open inbound ports (Cloudflare Tunnel only), SSH by key only, automatic security updates, containers run as non-root, DB not exposed publicly, encrypted backups |
| **Dependencies** | Minimal dependencies; Dependabot for npm, NuGet and GitHub Actions; `pnpm audit` and `dotnet list package --vulnerable` in CI; actions pinned to versions |
| **Child data** | See [child safety & privacy](child-safety-and-privacy.md): minimal data, parental consent, export and delete |

## 3. Automated checks (on every change)
| Check | Where |
|---|---|
| Secret scan (gitleaks) | Pre-commit + CI |
| Dependency vulnerabilities (`pnpm audit --audit-level high`, `dotnet list package --vulnerable --include-transitive`) | CI |
| Static analysis (CodeQL for JS/TS and C#) | CI (GitHub) |
| Every attack in the [attack list](ai-access-security.md#attack-list) of a finished card has a test (`check_attack_tests.py`) | CI |
| .NET analyzers + warnings as errors | Build |
| Dependabot updates | GitHub (weekly) |

## 4. Security review: after every milestone
Every milestone ends with a **security review task** (run with the `security-review` skill) **before** the milestone review. The milestone is not closed until high and critical findings are fixed.

The review covers:
1. **Automated:** run all scanners (`.claude/skills/security-review/scripts/security_scan.py`) and resolve the findings.
2. **Secrets:** scan the full git history; check that `.env.example` contains only placeholders.
3. **Changes this milestone:** review new endpoints, auth and authorization, input handling, uploads, headers and dependencies against §2 and the matching **OWASP ASVS Level 1** items.
4. **Child data:** any new data collected? Is it still minimal, consented, deletable and used only for [supervision and the child's development](child-safety-and-privacy.md#adult-supervision-and-online-time)?
5. **Report:** findings with severity (critical / high / medium / low), each fixed or turned into a task card. Logged in [security reviews](#security-review-log).

## Security review log
| Milestone | Date | Result | Open findings |
|---|---|---|---|
| Planning | 2026-12-15 | Repo and history scanned: no secrets or personal data | – |
| M0 | 2026-12-15 | Pass: secrets, hooks, CI scanning, dependency audits, container/compose exposure checked ([M0-12](../08-delivery/tasks/m0/m0-12-security-review.md)) | 3 low → M2-19, M3-13, M3-14 |
| M1 | 2026-12-16 | Pass: 4/4 scanners clean; image pipeline is tooling only and strips metadata; committed art has no EXIF/XMP/IPTC; kids screens have no external links or network calls ([M1-08](../08-delivery/tasks/m1/m1-08-security-review.md)) | – |
| M2 | 2026-12-17 | Pass: 4/4 scanners clean (incl. `pnpm audit` high+ with dexie, fake-indexeddb, @playwright/test); no HTML injection sinks or external URLs in `apps/kids/src`; pack paths are flat names + `encodeURIComponent`; every fetched JSON is schema-validated; progress holds only data-model fields (empty payloads, no PII); service worker caches same-origin only. Kids CSP and security headers added (`apps/kids/public/_headers`, verified against the built app with no violations) ([M2-19](../08-delivery/tasks/m2/m2-19-security-review.md)) | Low: headers not yet tested on a deployed Cloudflare Pages site; API headers/CORS → M3-13 |
| M3 | 2026-12-17 | Pass: 4/4 scanners clean; auth/session, per-parent access control, validation, headers, CORS and rate limits reviewed; no critical or high findings ([M3-13](../08-delivery/tasks/m3/m3-13-security-review.md)) | Medium: forwarded-header trust needs the API port unpublished, compose needs JWT key and CORS env (both M3-11); low: `AllowedHosts`, refresh race, PIN entropy, slug uniqueness, infra checks after deploy |
| M4 | 2026-12-17 | Pass: 4/4 scanners clean; staff authorization, token handling, upload sniffing, pack file names, AI draft handling and preview origin checks reviewed; no critical or high findings ([M4-11](../08-delivery/tasks/m4/m4-11-security-review.md)) | Medium: uploads not re-encoded, admin app has no CSP `_headers` (both before deploy); low: saved-content URL filter, orphan pack files, staff refresh duplication |
| M5 | 2026-12-18 | Pass: 4/4 scanners clean; seed JSON and catalog have no URL, HTML, email or phone; 93 lesson files are only `.json`/`.webp`; all 38 art files are 512×512 with no EXIF/XMP/ICC; the image picker only calls the existing media list; no API change ([M5-07](../08-delivery/tasks/m5/m5-07-security-review.md)) | 1 low: no prompt/tool log for the lesson art yet |
| M6 (code review) | 2026-12-20 | Pass: 4/4 scanners clean; `/account/export` and `DELETE /account` are scoped to the signed-in parent (export omits password and PIN hashes and sets `no-store`; delete re-checks the password, is rate limited and cascades children, progress, play days and rewards); `/children/{id}/summary` returns 404 for another parent's child; `playDay` is validated server-side (date window, 0–86400 s, max-merge); rewards are granted only on the server; the kids app has no new external links and the privacy link renders only when `VITE_PRIVACY_URL` is set. Fixed in review: children's data stayed in IndexedDB/localStorage after account deletion (now cleared on the device). Axe WCAG A/AA scan on 7 public screens and the parent tabs: clean | Low: an access token stays valid up to 15 min after account deletion (data endpoints then return empty, 404 or 401; `POST /children` may return 500 because the parent row is gone); add a parent-exists check on token validation. Open for the pre-launch pass (needs a deployment): backup restore test, headers on the deployed site, legal items in the [privacy notice](privacy-notice.md) |
| M7 child access | 2026-12-22 | Pass: 4/4 scanners clean; passes, link codes, the device cookie, offline renewals and the grown-up PIN reviewed; no critical or high findings ([M7-14](../08-delivery/tasks/m7/m7-14-access-security-review.md)) | 3 low, accepted: the PIN is checked on the device, its hash can be guessed with skill, a lost device cookie needs a new code |
| M8 | 2026-12-22 | Pass: 4/4 scanners clean; no new dependency, no API or CSP change, no HTML injection sink or new stored data; the next lesson re-checks access and the time limit ([M8-08](../08-delivery/tasks/m8/m8-08-security-review.md)) | – |
| M9 | 2026-12-23 | Pass: 4/4 scanners clean; new look only: gate, sign-in, passes, PIN and consent text unchanged; stickers shown early are display only; no new dependency, stored data, API or CSP change ([M9-07](../08-delivery/tasks/m9/m9-07-security-review.md)) | – |
| M10 | 2026-12-23 | Pass: 4/4 scanners clean; only the Studio can embed `/preview` (tested with real sites), reading media is staff only and by id, the Studio got its own strict headers (closes the M4 finding), and the kids policy now allows its API ([M10-08](../08-delivery/tasks/m10/m10-08-security-review.md)) | 1 low, accepted: missing Vietnamese is blocked in the Studio, not by the API |
| M11 | 2026-12-23 | Pass: 4/4 scanners clean; one new catalog field, no new endpoint, package or child data; no links or markup in the 83 lessons ([M11-04](../08-delivery/tasks/m11/m11-04-security-review.md)) | none |
| M12 | 2026-12-23 | Pass: 4/4 scanners clean; every path call checked with another parent, staff and a linked device; path names are plain text; the random device number is per child, not logged, in the download and deleted with the child; no new dependency ([M12-08](../08-delivery/tasks/m12/m12-08-security-review.md)) | none |
| M13 + M16-15 | 2026-12-24 | Pass: 4/4 scanners clean; scenes name plain `.webp` files only, checked by schema, build and loader; security headers unchanged; scenes and poses are not recorded; no new dependency; sign-in, roles and publishing tightened with 26 new attack tests ([M13-09](../08-delivery/tasks/m13/m13-09-security-review.md), [M16-15](../08-delivery/tasks/m16/m16-15-close-gaps.md)) | Low: lesson content is fully checked only in the Studio, until M16-02. Final art gets its own check in M13-08 |
| M18 | 2026-12-24 | Pass: 4/4 scanners clean; every place that takes a language checks the one list; an older app leaves out unknown languages before the full validation; no new outside dependency, stored data, API or CSP change ([M18-08](../08-delivery/tasks/m18/m18-08-security-review.md)) | none |
| M20 | 2026-12-24 | Pass: 4/4 scanners clean; only admin and author create lessons (endpoint matrix, all other callers refused); a new lesson always gets its own name, so progress never moves to it; place and language are checked on saving, review and publishing; titles are one line of plain text; session cleanup deletes only sessions expired for a day, used but unexpired ones stay to uncover a copy; no new data about a child ([M20-06](../08-delivery/tasks/m20/m20-06-security-review.md)) | none |
| M21 | 2026-12-25 | Pass: 4/4 scanners clean; what a child types never leaves the screen (storage, requests, console and address searched in a browser), only right or wrong and the attempt are recorded, own words not at all; HTML in lessons is shown as text; very long texts do not freeze the app; the list of formats is built into the API; no new data, API, dependency or CSP change ([M21-09](../08-delivery/tasks/m21/m21-09-security-review.md)) | none |
| M14 | 2026-12-25 | Pass: 4/4 scanners clean; drawings never leave the device (every message of a drawing session read in a browser: numbers only); the adult gets time, results and the number of drawings of their own children only; Art corner addresses are for admins; pictures are PNG or WebP by their bytes, ≤ 100 KB, also in the Studio's preview (limit added in this review); browsers may send `PATCH` from the allowed addresses; no new outside dependency, headers unchanged ([M14-12](../08-delivery/tasks/m14/m14-12-security-privacy-review.md)) | Low: the final consent text waits for the lawyer |
| M15 | 2026-12-25 | Pass: 4/4 scanners clean; every scene address is for admins only (endpoint matrix, all other callers refused); the API reads a scene strictly, drops unknown fields and accepts only listed clothes, movements and celebrations, numbers in range and plain picture names, so a scene never becomes HTML, a style or an address; preview messages are taken only from the Studio's window and address, at most 60 pictures of 1 MB; only `/preview` can be embedded, only by the Studio; publishing twice at once or failing halfway leaves the old version; no new outside dependency and no data about children ([M15-13](../08-delivery/tasks/m15/m15-13-security-review.md)) | 1 low: using an earlier version again does not ask when another window saved in between |
| M16 | 2026-12-26 | Pass: 4/4 scanners clean; AI tools sign in with OAuth and PKCE or use a guest key, have their own database login without family tables and no way to publish; 50 attacks each have a test, 109 of 111 protections were noticed when switched off and the other two have a second wall; the free attack and this review found four gaps, all fixed (tokens in addresses, invisible letters, disguised links, names in the log) ([M16-TS](../08-delivery/tasks/m16/m16-ts-attack-gate.md), [M16-12](../08-delivery/tasks/m16/m16-12-security-review.md)) | Low: an account that made something cannot be deleted yet, needed before others get access. The free attack was not done by a fresh session |
