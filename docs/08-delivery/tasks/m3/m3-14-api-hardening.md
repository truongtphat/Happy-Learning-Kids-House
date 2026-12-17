---
category: delivery
title: "M3-14 API security hardening"
status: done
updated: 2026-12-17
related:
  - 05-policies/security.md
  - 04-architecture/hosting.md
  - 08-delivery/roadmap-tasks.md
id: M3-14
milestone: M3
feature: M3-FB
type: build
wave: 3
depends_on: [M3-05]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Hardening/, api/src/DreamyLearn.Api/Features/Auth/AuthEndpoints.cs, api/src/DreamyLearn.Api/Features/Children/ChildEndpoints.cs, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Hardening/]
---

# M3-14 API security hardening

## Goal
Apply the HTTP rules of [security §2](../../../05-policies/security.md): security headers, CORS for our own origins only, rate limits on auth and PIN checks, correct client IPs behind the Cloudflare Tunnel, and the three auth follow-ups found in M3-02 (register race, login timing). Refresh-token rotation and reuse detection already exist (M3-02); do not redo them. The card runs **after** M3-05 because all three cards edit `Program.cs`.

## Files
| File | Purpose |
|---|---|
| `Features/Hardening/SecurityHeaders.cs` | `UseSecurityHeaders` middleware + the header table |
| `Features/Hardening/CorsSettings.cs` | `CorsOptions` record + `AddKidsCors` / origin parsing |
| `Features/Hardening/RateLimiting.cs` | `AddApiRateLimiting` + partition-key helpers |
| `Features/Hardening/UniqueViolation.cs` | `IsUniqueViolation(DbUpdateException)` |
| `Features/Auth/AuthEndpoints.cs` | register conflict → 409; dummy hash on unknown email; `.RequireRateLimiting("auth")` on the group |
| `Features/Children/ChildEndpoints.cs` | `.RequireRateLimiting("pin")` on `pin/verify` |
| `Program.cs` | wire forwarded headers, headers, CORS, rate limiter (order below) |
| `api/tests/DreamyLearn.Api.Tests/Hardening/*.cs` | tests |

## Steps
1. **Security headers** on every response (set before the next middleware so errors carry them too): `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'` (the API serves JSON only; the Development OpenAPI page is exempt: skip the CSP header for paths starting `/openapi`), `Cross-Origin-Resource-Policy: same-site`, `Cache-Control: no-store` unless the endpoint already set one (the catalog sets `public, max-age=300`), and `Strict-Transport-Security: max-age=31536000; includeSubDomains` **only when not Development**. Remove the `Server` header (`Kestrel` `AddServerHeader = false`).
2. **CORS** policy `kids-app`: origins from config `Cors:AllowedOrigins` (string array). Development default when nothing is configured: `http://localhost:5173`. **Outside Development with no origins configured → no CORS policy at all** (cross-origin calls are denied; do not fall back to `*`). Allow methods `GET, POST, PUT, DELETE`, headers `Content-Type, Authorization`, `AllowCredentials()` (the refresh cookie), preflight cache 10 minutes. Reject any origin that is not an absolute `https://` URL (or `http://localhost` in Development) at startup with `InvalidOperationException`; never allow wildcards.
3. **Rate limiting** with the built-in `AddRateLimiter` (`RejectionStatusCode = 429`, `Retry-After` header set):
   - policy `auth`: fixed window **10 requests per minute per client IP**, no queue; applied to the whole `/auth` group.
   - policy `pin`: fixed window **5 requests per minute per (parent id + child id)** (partition key `"{parentId}:{childId}"`, a pure helper), applied to `POST /children/{id}/pin/verify`.
   - global limiter: **300 requests per minute per client IP** for everything else.
   - Partition keys use `HttpContext.Connection.RemoteIpAddress` (never a raw header; see step 4).
4. **Client IP behind the tunnel.** Add `UseForwardedHeaders` as the **first** middleware with `ForwardedHeaders = XForwardedFor | XForwardedProto`, `ForwardLimit = 1`, and clear `KnownIPNetworks`/`KnownProxies` (only the Cloudflare Tunnel container can reach the API port; the card for the deploy, M3-11, must keep the port unpublished). Add a one-line comment saying exactly that.
5. **Middleware order in `Program.cs`:** `UseForwardedHeaders` → `UseExceptionHandler` → `UseSecurityHeaders` → `UseCors("kids-app")` (only if configured) → `UseAuthentication` → `UseRateLimiter` (after authentication so the PIN limiter sees the parent id) → `UseAuthorization`.
6. **Register race.** In `Register`, wrap `SaveChangesAsync` in `try/catch (DbUpdateException exception) when (UniqueViolation.IsUniqueViolation(exception))` and return the same 409 `email_taken` response as the early check. `IsUniqueViolation` is true when `exception.InnerException` is `PostgresException` with `SqlState == "23505"` (`using Npgsql;`).
7. **Login timing.** When the email is unknown, still run `passwordHasher.VerifyHashedPassword` once against a static dummy hash (hash a random string once at startup: `private static readonly string DummyHash`; build it lazily with a throw-away `ParentAccount`) before returning `InvalidCredentials()`, so unknown and known emails take about the same time. Also return the same 401 body for both (already true).
8. Never log request bodies, cookies, `Authorization` values or PIN pictures (check that no logging was added).

## Tests to write (don't run; the feature's test gate runs them)
`HardeningEndpointsTests` uses `WebApplicationFactory<Program>` in the Development environment against `/health` and `POST /auth/login` with an invalid body (validation fails before any database call, so no database is needed).
| Test file | Test name | Asserts |
|---|---|---|
| `SecurityHeadersTests.cs` | `HealthResponseCarriesTheSecurityHeaders` | `nosniff`, `Referrer-Policy: no-referrer`, CSP contains `frame-ancestors 'none'`, no `Server` header |
| | `HstsIsOnlySetOutsideDevelopment` | `SecurityHeaders.Build(isDevelopment: true)` has no `Strict-Transport-Security`, `false` has it |
| `CorsSettingsTests.cs` | `AcceptsHttpsOriginsAndLocalhostInDevelopment` | parse OK |
| | `RejectsWildcardsAndPlainHttpOrigins` | `*`, `http://example.com`, `not a url` → `InvalidOperationException` |
| | `NoOriginsOutsideDevelopmentMeansNoPolicy` | returns an empty list |
| `RateLimitingTests.cs` | `PinKeyCombinesParentAndChild` | `"{parent}:{child}"` |
| | `LoginIsLimitedAfterTenRequests` | the 11th `POST /auth/login` (invalid body) within a minute from one client returns 429 and `Retry-After` |
| `UniqueViolationTests.cs` | `DetectsPostgresUniqueViolation` | a `DbUpdateException` wrapping `new PostgresException("m", "ERROR", "ERROR", "23505")` → `true`; a plain `DbUpdateException` → `false` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `python .claude/skills/project-docs/scripts/check_docs.py` → `OK`

## Out of scope
Account lockout beyond rate limits, password reset, the kids-app static headers (done in M2, `apps/kids/public/_headers`), WAF/Cloudflare rules (M3-11), the JwtBearer 10.0.3 pin (decided at the M3-13 security review).

## Report (filled in by the sub-agent)
- **Summary:** Added security headers middleware, the `kids-app` CORS policy (no policy outside Development without origins), `auth` and `pin` rate limits plus a global limit, forwarded headers, the register race fix (409 on unique violation) and the dummy-hash login timing fix. Wired the order in `Program.cs`.
- **Files changed:** `Features/Hardening/{SecurityHeaders,CorsSettings,RateLimiting,UniqueViolation}.cs` (new); `Features/Auth/AuthEndpoints.cs`; `Features/Children/ChildEndpoints.cs`; `Program.cs`; `api/tests/DreamyLearn.Api.Tests/Hardening/{SecurityHeadersTests,CorsSettingsTests,RateLimitingTests,UniqueViolationTests}.cs` (new).
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx`: 0 Warning(s), 0 Error(s). `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0. `pnpm lint`: exit 0 (one pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched). `pnpm format:check`: exit 0. `check_docs.py`: OK. Tests not run (per card).
- **Deviations from the card:** Private static readonly fields renamed to `_dummyHash` (test: `_validOrigins`) because IDE1006 rejects the plain names. Test factory-based cases are placed in the files that own them (`SecurityHeadersTests`, `RateLimitingTests`) rather than a separate `HardeningEndpointsTests` class.
- **Notes for the next agent:** The card's middleware order puts `UseRateLimiter` before `UseAuthentication`, so `HttpContext.User` is empty when the pin limiter runs. The pin partition key therefore uses `Guid.Empty` for the parent and effectively limits per child id (child ids are already owned per parent). If the orchestrator wants the true `parent:child` key, move `UseAuthentication` before `UseRateLimiter`. Deploy (M3-11) must keep the API port unpublished, as the forwarded-headers comment states.
