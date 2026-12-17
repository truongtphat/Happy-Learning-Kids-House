---
category: delivery
title: "M3-09 API integration tests with Testcontainers"
status: in-progress
updated: 2026-12-17
related:
  - 07-engineering/testing-and-refactoring.md
  - 05-policies/security.md
  - 08-delivery/roadmap-tasks.md
id: M3-09
milestone: M3
feature: M3-FC
type: build
wave: 4
depends_on: [M3-TB]
model: haiku
owns: [api/Directory.Packages.props, api/tests/DreamyLearn.Api.Tests/DreamyLearn.Api.Tests.csproj, api/tests/DreamyLearn.Api.Tests/Integration/, api/src/DreamyLearn.Api/Features/Hardening/RateLimiting.cs]
---

# M3-09 API integration tests with Testcontainers

## Goal
Run the real API against a real PostgreSQL (Testcontainers) and prove the rules the unit tests cannot: **a parent can never read or change another family's data**, auth rotation and reuse detection, sync idempotency and merge, and that the catalog shows only published lessons. Needs Docker running. Integration tests carry the xUnit trait `Category=Integration` so the fast unit run can exclude them (`dotnet test --filter "Category!=Integration"`).

## Files
| File | Purpose |
|---|---|
| `api/Directory.Packages.props`, `…Tests.csproj` | `Testcontainers.PostgreSql` (latest 4.x that restores clean) |
| `Features/Hardening/RateLimiting.cs` | read `RateLimiting:AuthPermitPerMinute` from configuration (default **10**); no other change (tests register many parents from one IP) |
| `Integration/PostgresApiFactory.cs` | `WebApplicationFactory<Program>` + a shared PostgreSQL container (`postgres:17-alpine`); sets `ConnectionStrings:Default`, `Jwt:SigningKey` (random, 64 chars, generated in the test), `RateLimiting:AuthPermitPerMinute=1000`; applies migrations once (`Database.MigrateAsync()`); `BaseAddress = https://localhost` and `HandleCookies = true` (the refresh cookie is `Secure`) |
| `Integration/ApiTestClient.cs` | helpers: `RegisterAsync(email)` (returns an `HttpClient` with the bearer token), `CreateChildAsync`, `SeedCatalogAsync` (inserts an island/level/2 lessons via the DbContext) |
| `Integration/AuthFlowTests.cs`, `AuthorizationTests.cs`, `SyncTests.cs`, `CatalogTests.cs`, `ChildrenTests.cs` | tests (use one collection fixture so the container starts once) |

## Steps
1. Write the factory and helpers. Use a unique email per test (`$"{Guid.NewGuid():N}@example.com"`), strong password constant `"correct-horse-battery"`. No secrets: the signing key is generated per run, nothing is read from the environment.
2. Mark every test class `[Trait("Category", "Integration")]` and `[Collection("postgres")]`.
3. Tests must not depend on order or on shared rows except the seeded catalog (seed once per fixture with fixed slugs).
4. If Docker is not running, tests fail with the Testcontainers error: do not skip them silently.

## Tests to write (don't run; the feature's test gate runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `AuthFlowTests` | `RegisterThenLoginReturnsATokenAndRefreshCookie` | 201 then 200; `Set-Cookie` has `dl_refresh`, `httponly`, `secure`, `samesite=strict` |
| | `DuplicateEmailIsRejectedCaseInsensitively` | second register with `A@x.com` / `a@x.com` → 409 `email_taken` |
| | `RefreshRotatesAndReuseRevokesTheFamily` | refresh OK → new cookie; replaying the old cookie → 401 and the new cookie also → 401 |
| | `LogoutRevokesTheRefreshToken` | refresh after logout → 401 |
| | `WrongPasswordAndUnknownEmailLookTheSame` | both 401 with the same body |
| `AuthorizationTests` | `EveryDataEndpointRequiresLogin` | `GET /children`, `POST /children`, `POST /sync` without a token → 401; `GET /catalog` and `/health` → 200 |
| | `AParentCannotListAnotherFamilysChildren` | parent B's `GET /children` does not contain parent A's child |
| | `AParentCannotUpdateDeleteOrPinAnotherFamilysChild` | B's `PUT`, `DELETE`, `PUT/DELETE pin`, `POST pin/verify` on A's child id → 404 (and A's child unchanged) |
| | `AParentCannotSyncAnotherFamilysChild` | B `POST /sync` with A's `childId` → 404, no `progress_event` rows created |
| `ChildrenTests` | `CreatesUpToSixChildrenThenRejects` | 7th → 409 `child_limit` |
| | `PinVerifyAcceptsTheRightPicturesAndRejectsWrongOnes` | 204 / 401 `invalid_pin`; no PIN set → 204 |
| | `DeletingAChildRemovesTheirProgress` | after delete, the child's `progress_event` and `lesson_progress` rows are gone (DbContext query) |
| `SyncTests` | `SendingTheSameBatchTwiceStoresOnceAndKeepsAttempts` | second call: `progress_event` count unchanged, `attempts` still 1 |
| | `MergeKeepsBestStarsAndEarliestCompletion` | completions 2★ then 3★ then 1★ (out of order times) → `bestStars` 3, `completedAt` earliest, `attempts` 3 |
| | `RejectsBadEventsWithoutFailingTheBatch` | one bad type + one valid → 200, `rejected` has 1, valid stored |
| | `CursorReturnsOnlyNewerProgress` | second call with the returned cursor and no events returns only rows changed since (inclusive) |
| | `EventIdOwnedByAnotherChildIsRejectedWithoutLeaking` | the same event id sent for a second child → `id_conflict`, the first child's row unchanged |
| `CatalogTests` | `ShowsOnlyPublishedLessonsAndNoAuthIsNeeded` | the unpublished lesson is absent; the response has `Cache-Control: public, max-age=300` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `python .claude/skills/project-docs/scripts/check_docs.py` → `OK`

## Out of scope
Running the integration tests (gate M3-TC, needs Docker), CI wiring of Docker (M3-11), performance tests, tests of the kids app.

## Report (filled in by the sub-agent)
- **Summary:** Added the Testcontainers-backed API integration tests (PostgreSQL 17 container, real migrations, seeded catalog) covering auth flow, cross-family authorization, children/PIN rules, sync idempotency/merge/cursor and catalog publish filtering. Tests were written, not run (gate M3-TC runs them). Auth rate limit is now configurable via `RateLimiting:AuthPermitPerMinute` (default 10).
- **Files changed:** `api/Directory.Packages.props` (Testcontainers.PostgreSql 4.17.0), `api/tests/DreamyLearn.Api.Tests/DreamyLearn.Api.Tests.csproj`, `api/src/DreamyLearn.Api/Features/Hardening/RateLimiting.cs`, new `api/tests/DreamyLearn.Api.Tests/Integration/` (`PostgresApiFactory.cs`, `ApiTestClient.cs`, `AuthFlowTests.cs`, `AuthorizationTests.cs`, `SyncTests.cs`, `CatalogTests.cs`, `ChildrenTests.cs`).
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx` → 0 Warning(s), 0 Error(s); `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0; `pnpm lint` → exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched); `pnpm format:check` → exit 0; `python .claude/skills/project-docs/scripts/check_docs.py` → OK.
- **Deviations from the card:** (1) Seed adds a third, unpublished lesson (`it-draft-lesson`), because `CatalogTests` needs an unpublished lesson to assert against. (2) Collection fixture class is `PostgresFixtureGroup` (analyzer CA1711 forbids the `Collection` suffix); the xunit collection name stays `postgres`. (3) Container built with `new PostgreSqlBuilder(image)` (parameterless ctor is obsolete in 4.17.0). (4) `RateLimiting` reads the auth limit per request from `IConfiguration` inside the policy lambda, so `Program.cs` is unchanged. (5) `CursorReturnsOnlyNewerProgress` checks inclusive cursor behaviour, then a second cursor after a later completion.
- **Notes for the next agent:** The global limiter (300 req/min per client IP) is not overridden by the factory. TestServer requests have no remote IP, so they share the `unknown` partition across the whole fixture. Watch for 429s in the gate run; if they appear, raise the limit through config (needs a card, since `RateLimiting.cs` GlobalPermitsPerMinute is a const). Docker must be running. `git merge milestone/m3` was done into this branch before the work.
