---
category: delivery
title: "M3-02 Parent auth: register, login, refresh, logout"
status: in-progress
updated: 2026-12-17
related:
  - 05-policies/security.md
  - 05-policies/child-safety-and-privacy.md
  - 08-delivery/roadmap-tasks.md
id: M3-02
milestone: M3
feature: M3-FA
type: build
wave: 2
depends_on: [M3-01]
model: haiku
owns: [api/Directory.Packages.props, api/src/DreamyLearn.Api/DreamyLearn.Api.csproj, api/src/DreamyLearn.Api/Program.cs, api/src/DreamyLearn.Api/Features/Auth/, api/src/DreamyLearn.Api/Features/Health/HealthEndpoints.cs, api/src/DreamyLearn.Api/Data/Entities/RefreshToken.cs, api/src/DreamyLearn.Api/Data/DreamyLearnDbContext.cs, api/src/DreamyLearn.Api/Data/Migrations/, api/tests/DreamyLearn.Api.Tests/Auth/]
---

# M3-02 Parent auth: register, login, refresh, logout

## Goal
Parents sign up and log in with email + password (rules in [security §2](../../../05-policies/security.md)): a 15-minute JWT access token, a rotating refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie, and **deny by default** for every other endpoint. The security-critical rules are pure functions so they are unit-tested without a database; endpoint tests that use PostgreSQL come with M3-09.

## Files
| File | Purpose |
|---|---|
| `Features/Auth/AuthOptions.cs` | `Issuer`, `Audience`, `SigningKey`, `AccessTokenMinutes` (15), `RefreshTokenDays` (30) bound from `Jwt:*` |
| `Features/Auth/AuthRequests.cs` | request/response records and `AuthRequestValidator` |
| `Features/Auth/TokenService.cs` | create/validate access tokens, create + hash refresh tokens |
| `Features/Auth/RefreshTokenRules.cs` | pure rotation/reuse rules |
| `Features/Auth/AuthEndpoints.cs` | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` |
| `Data/Entities/RefreshToken.cs` | refresh token entity |
| `Data/DreamyLearnDbContext.cs` | `DbSet<RefreshToken> RefreshTokens` + config |
| `Data/Migrations/` | generated `AddRefreshToken` |
| `Program.cs` | authentication, authorization (fallback policy), map endpoints |
| `Features/Health/HealthEndpoints.cs` | add `.AllowAnonymous()` |
| `api/tests/DreamyLearn.Api.Tests/Auth/*.cs` | unit tests |

## Steps
1. **Packages:** run `dotnet add api/src/DreamyLearn.Api package Microsoft.AspNetCore.Authentication.JwtBearer --version 10.0.16` and the same for `Microsoft.Extensions.Identity.Core` (central package management writes `Directory.Packages.props` and the `.csproj` reference).
2. **Entity `RefreshToken`:** Id: Guid, ParentId: Guid (FK to `ParentAccount`, cascade), FamilyId: Guid, TokenHash: string (unique index), CreatedAt, ExpiresAt: DateTimeOffset, UsedAt: DateTimeOffset?, RevokedAt: DateTimeOffset?. Table `refresh_token`. Then `dotnet ef migrations add AddRefreshToken --project api/src/DreamyLearn.Api --output-dir Data/Migrations`.
3. **`AuthRequestValidator`** (static, returns `IReadOnlyList<string>` error codes; empty = valid):
   - Register: email matches `^[^@\s]+@[^@\s]+\.[^@\s]+$` and ≤ 320 chars (`invalid_email`); password length ≥ 10 and ≤ 128 (`weak_password`); `uiLocale` is `en` or `vi` (`invalid_locale`); `consent` is true (`consent_required`).
   - Login: email and password non-empty.
   - Emails are trimmed and lowercased before use.
4. **`TokenService`:**
   - `CreateAccessToken(Guid parentId, DateTimeOffset now)` → JWT (HS256, `System.IdentityModel.Tokens.Jwt` types come with JwtBearer) with claims `sub` = parent id, issuer, audience, `exp` = now + `AccessTokenMinutes`. The signing key must be ≥ 32 bytes (`Encoding.UTF8`); a shorter key throws `InvalidOperationException` when the service is created.
   - `CreateRefreshToken()` → 32 random bytes (`RandomNumberGenerator`), returned as base64url (`Token`) plus `Hash` = `Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)))`. Only the hash is stored.
   - `HashRefreshToken(string token)` → the same hash.
5. **`RefreshTokenRules.Evaluate(RefreshToken token, DateTimeOffset now)`** returns `RefreshTokenState`: `Revoked` if `RevokedAt` is set; `Reused` if `UsedAt` is set; `Expired` if `now >= ExpiresAt`; otherwise `Valid`. (Check in that order.)
6. **`Program.cs`:** bind `AuthOptions` from `Jwt`. In Development, if `Jwt:SigningKey` is missing, generate a random 64-byte key for the process (tokens die on restart); in any other environment a missing key throws at startup. `AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(...)` validating issuer, audience, lifetime (`ClockSkew = TimeSpan.FromSeconds(30)`) and signing key. `AddAuthorization(o => o.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build())` so every endpoint needs login unless it says `.AllowAnonymous()`. Register `PasswordHasher<ParentAccount>` and `TokenService` as singletons/scoped as appropriate. Order: `UseExceptionHandler`, `UseAuthentication`, `UseAuthorization`, then the maps. Add `.AllowAnonymous()` to `/health`.
7. **Endpoints** (all `.AllowAnonymous()`; failures are `ProblemDetails`, never a stack trace):
   - `POST /auth/register` `{ email, password, uiLocale, consent }` → validate (400 with the error codes); if the email exists → 409 `email_taken`; create `ParentAccount` (`PasswordHash` from `PasswordHasher<ParentAccount>.HashPassword`, `ConsentAt` = now); start a refresh family; 201 `{ accessToken, expiresInSeconds }` and the refresh cookie.
   - `POST /auth/login` `{ email, password }` → find by lowercase email; unknown email **or** wrong password → the same 401 `invalid_credentials` (no user enumeration); success → same response as register; a successful `VerifyHashedPassword` that returns `SuccessRehashNeeded` re-saves the hash.
   - `POST /auth/refresh` (no body; cookie `dl_refresh`) → hash the cookie value and load the token; missing → 401. Evaluate: `Valid` → mark it `UsedAt = now`, create the next token **in the same family**, return a new access token and a new cookie; `Reused` → **revoke the whole family** (`RevokedAt = now` on every token of the family) and return 401 (stolen-token defence); `Expired`/`Revoked` → 401.
   - `POST /auth/logout` (cookie) → revoke the token's family, clear the cookie, 204 (also 204 if there was no cookie).
   - Cookie: name `dl_refresh`, `HttpOnly = true`, `Secure = true`, `SameSite = Strict`, `Path = "/auth"`, `Expires` = token expiry. Never log tokens or passwords.
8. The access token is returned in the JSON body only (the browser keeps it in memory; never `localStorage`).

## Tests to write (don't run; the feature's test gate runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `Auth/AuthRequestValidatorTests.cs` | `AcceptsAValidRegistration` | no errors |
| | `RejectsBadEmailShortPasswordBadLocaleAndMissingConsent` | the four codes `invalid_email`, `weak_password`, `invalid_locale`, `consent_required` are all returned for a request that breaks all four |
| | `NormalizesEmail` | `"  Parent@Example.COM "` → `parent@example.com` |
| `Auth/TokenServiceTests.cs` | `AccessTokenCarriesSubjectAndExpiry` | decode: `sub` equals the parent id, `exp` = now + 15 min |
| | `AccessTokenValidatesWithTheSigningKey` | validates with the key; fails with a different key |
| | `ShortSigningKeyIsRejected` | a 16-byte key throws `InvalidOperationException` |
| | `RefreshTokensAreRandomAndHashed` | two tokens differ; `Hash` is 64 hex chars; `HashRefreshToken(token)` equals `Hash`; the hash does not contain the token |
| `Auth/RefreshTokenRulesTests.cs` | `ValidWhenFreshAndUnused` | `Valid` |
| | `ExpiredAfterExpiry` | `Expired` |
| | `UsedTokenIsReused` | `Reused` |
| | `RevokedWinsOverEverything` | revoked + used + expired → `Revoked` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet ef migrations script --idempotent --project api/src/DreamyLearn.Api` → exit 0 and contains `CREATE TABLE refresh_token`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `git grep -n -i "signingkey" -- ":!*.md" ":!*Tests*"` → only reads of configuration (no literal key); `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Rate limiting and login lockout (M3-14), email verification and password reset (later), child profiles (M3-03), CORS and security headers (M3-14), endpoint tests against PostgreSQL (M3-09), the kids app login screen (M3-07).

## Report (filled in by the sub-agent)
- **Summary:** Parent auth built: register, login, refresh (rotating, reuse revokes the family) and logout under `/auth`; JWT access tokens (15 min) and `dl_refresh` HttpOnly cookie; fallback policy denies anonymous access except `/health`, `/auth/*` and dev OpenAPI. Tests written, not run.
- **Files changed:** `api/Directory.Packages.props`, `api/src/DreamyLearn.Api/DreamyLearn.Api.csproj`, `Program.cs`, `Features/Auth/{AuthOptions,AuthRequests,TokenService,RefreshTokenRules,AuthEndpoints}.cs`, `Features/Health/HealthEndpoints.cs`, `Data/Entities/RefreshToken.cs`, `Data/DreamyLearnDbContext.cs`, `Data/Migrations/20261217040816_AddRefreshToken*.cs` + snapshot, `api/tests/DreamyLearn.Api.Tests/Auth/{AuthRequestValidatorTests,TokenServiceTests,RefreshTokenRulesTests}.cs`.
- **Static checks + results:**
  - `dotnet build api/DreamyLearn.slnx`: 0 Warning(s), 0 Error(s)
  - `dotnet ef migrations script --idempotent --project api/src/DreamyLearn.Api`: exit 0, contains `CREATE TABLE refresh_token`
  - `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0
  - `git grep -n -i "signingkey"` (non-md, non-test): only configuration reads and the generated dev key; no literal key
  - `pnpm lint`: exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched)
  - `pnpm format:check`: exit 0
- **Deviations from the card:**
  - `Microsoft.AspNetCore.Authentication.JwtBearer` pinned to **10.0.3**, not 10.0.16. 10.0.16 pulls `Microsoft.IdentityModel.Tokens` 8.19.2, which depends on `Microsoft.Bcl.Cryptography` 10.0.2; NU1903 (GHSA-jhxf-6qff-p2jg) is reported for every 10.0.x Bcl.Cryptography tried (10.0.2 to 10.0.12) and warnings-as-errors fails restore. Pinning IdentityModel to 8.14.0 was a downgrade error. 10.0.3 restores clean. Needs a security-review look.
  - `Microsoft.Extensions.Identity.Core` not added: it is part of the ASP.NET Core shared framework (NU1510 rejects the reference). `PasswordHasher<T>` is available as-is.
  - Private static readonly fields named `_emailPattern` and `_now` (IDE1006 requires the `_` prefix).
  - Login with empty email or password returns 400 with `errors: ["missing_credentials"]` (card did not name a code). All auth failures are ProblemDetails with an `errors` array of codes.
- **Notes for the next agent:**
  - Register race: two concurrent registrations of the same email hit the unique index and return 500, not 409 `email_taken`. Handle `DbUpdateException` in M3-09 or later.
  - Login for an unknown email skips the password hash, so response time can reveal which emails exist. Consider a dummy verify in the rate-limit work (M3-14).
  - `ef` tools are 10.0.1 vs runtime 10.0.16 (warning only).
  - Endpoint tests against PostgreSQL are M3-09. `Program` now throws at startup when `Jwt:SigningKey` is missing outside Development, so `HealthEndpointsTests` (WebApplicationFactory) needs Development or a configured key. Check this in the test gate; not run here.
