---
category: delivery
title: "M3-13 Security review"
status: done
updated: 2026-12-17
related:
  - 05-policies/security.md
  - 08-delivery/roadmap-tasks.md
id: M3-13
milestone: M3
feature: M3-REVIEW
type: review
wave: 6
depends_on: [M3-TC]
model: main
owns: [docs/05-policies/security.md, docs/08-delivery/]
---

# M3-13 Security review

## Goal
M3 (API, accounts, sync, parent area) stays secure by default before it closes ([security policy](../../../05-policies/security.md)).

## Report
- **Scan:** `security_scan.py` printed `OK: 4/4 scanners clean` (tracked secret files, gitleaks incl. history, `pnpm audit` high+, `dotnet list package --vulnerable --include-transitive`). `.env.example` files hold placeholders only; no `.env` tracked.
- **Auth:** PBKDF2 via Identity `PasswordHasher`; access JWT 15 min with issuer, audience, lifetime and signing key validated, key at least 32 bytes and required outside Development; refresh token 32 random bytes, stored as SHA-256, rotated on use, family revoked on reuse, `HttpOnly; Secure; SameSite=Strict; Path=/auth` cookie; access token held in memory only (no `localStorage` for tokens); register race returns 409; unknown-email login does a dummy hash. Deny-by-default fallback policy.
- **Access control:** every `/children` and `/sync` query is scoped by the caller's parent id (`FindOwnedChildAsync`, sync ownership check); other parents' children return 404; progress event ids owned by another child are rejected (`id_conflict`).
- **Input and errors:** request validators, 256 KB body cap, 200 events per sync, EF Core parameterized queries, `ProblemDetails` without stack traces, no body/token/PIN logging.
- **HTTP:** nosniff, no-referrer, API CSP, CORP, `no-store`, HSTS outside Development, no `Server` header; CORS only for configured https origins (no policy when none); rate limits: auth 10/min per IP, PIN 5/min per child, global 300/min per IP. The kids app CSP stays strict.
- **Child data:** no new fields beyond the data model (nickname, avatar, birth year, locale, voices, picture-PIN hash, progress events with empty/answer payloads).
- **Dependencies:** no vulnerable packages. JwtBearer stays pinned to 10.0.3: the 10.0.16 blocker (GHSA-jhxf-6qff-p2jg) is a runtime-package advisory for versions up to 10.0.15, so the pin itself is not vulnerable; the Docker image uses the current `aspnet:10.0` runtime.
- **Fixed in this review:** the stale comment in `RateLimiting.PinKey` (the limiter runs after authentication).

### Findings (no critical, no high)
| Severity | Finding | Action |
|---|---|---|
| Medium | Forwarded headers trust any sender (`KnownProxies` cleared); safe only while the API port is reachable by the Tunnel alone. `infra/docker-compose.yml` binds `127.0.0.1:8080` | M3-11: keep the port unpublished or loopback-only, no inbound firewall ports; re-check after deploy |
| Medium | The compose `api` service passes no `Jwt__SigningKey` or `Cors__AllowedOrigins`; production fails closed at startup | M3-11: add both from server `.env` (signing key at least 32 random bytes) |
| Low | `AllowedHosts` is `*` in `appsettings.json` | M3-11: set to the API hostname |
| Low | Refresh rotation is not atomic: two simultaneous refreshes with one token can both succeed | Accept for MVP; revisit with a conditional update |
| Low | Picture PIN has low entropy; it is a profile switch, limited to 5 tries/min, not an account boundary | Accept; never reuse it for parent actions |
| Low | Lesson slug is unique only per level, sync picks the lowest id | Make slugs globally unique before content grows (carried from M3-05) |
| Low | Headers and CORS untested on the deployed site; infra checks (SSH keys, encrypted backups, Tunnel-only) wait for M3-10/M3-11 | Re-run those checks as part of M3-11 |
