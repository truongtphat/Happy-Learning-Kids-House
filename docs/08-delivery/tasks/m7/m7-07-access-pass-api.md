---
category: delivery
title: "M7-07 API: access passes"
status: todo
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-07
milestone: M7
feature: M7-FC
type: build
wave: 2
depends_on: [M7-06]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/AccessPasses/, api/src/DreamyLearn.Api/Data/, api/src/DreamyLearn.Api/Features/Account/, api/tests/DreamyLearn.Api.Tests/AccessPasses/, api/tests/DreamyLearn.Api.Tests/Integration/AccessPassTests.cs]
---

# M7-07 API: access passes

## Goal
A parent can open, renew and end the time during which a child may play ([spec](../../../01-product/child-access-spec.md#access-pass)). Follow the `api-feature` skill; copy the ownership pattern of `Features/Children`.

## Files
| File | Purpose |
|---|---|
| `Data/Entities/AccessPass.cs` | entity |
| `Data/DreamyLearnDbContext.cs` | `AccessPasses` set and `ConfigureAccessPasses` |
| `Features/AccessPasses/AccessPassRules.cs` | pure rules |
| `Features/AccessPasses/AccessPassRequests.cs` | request and response records |
| `Features/AccessPasses/AccessPassEndpoints.cs` | endpoints |
| `Program.cs` | one line: `app.MapAccessPassEndpoints();` |
| `Features/Account/*` | passes added to the account download |

## Steps
1. Entity `AccessPass`: `Guid Id`, `Guid ChildId`, `DateTimeOffset StartsAt`, `DateTimeOffset EndsAt`, `DateTimeOffset? EndedAt` (set when an adult ends it early), `DateTimeOffset CreatedAt`. Table `access_pass`; foreign key to `ChildProfile` with cascade delete; index on `(ChildId, CreatedAt)`.
2. `AccessPassRules` (pure): `MaxDays = 366`; `bool IsValidEnd(DateTimeOffset endsAt, DateTimeOffset now)` is true when `endsAt > now` and `endsAt <= now.AddDays(MaxDays)`; `bool IsActive(AccessPass pass, DateTimeOffset now)` is true when `EndedAt is null && StartsAt <= now && now < EndsAt`. The newest row by `CreatedAt` is the child's current pass; older rows are history.
3. Endpoints in a group `/children/{id:guid}/pass` with `.RequireAuthorization()`. Every one first loads the child by id **and** `user.GetParentId()`; no match returns 404.
   - `GET` → 200 `AccessPassResponse(DateTimeOffset? EndsAt, bool Active)`; `(null, false)` when there is no pass.
   - `PUT` with `OpenPassRequest(DateTimeOffset? EndsAt, string? Password)` → 200 `AccessPassResponse`. Missing password → 400 `missing_credentials`; wrong password → 401 `invalid_credentials` (verify as `DeleteAccount` does); invalid end → 400 `invalid_pass_end`. Adds a new row; never edits an old one. `.RequireRateLimiting(RateLimiting.AuthPolicy)`.
   - `DELETE` → 204; sets `EndedAt = now` on the current pass if active; 204 also when nothing is active. No password: ending access is always safe.
4. Migration: `dotnet ef migrations add AddAccessPass --project api/src/DreamyLearn.Api`. It must only create `access_pass`.
5. Download: add `IReadOnlyList<ExportedAccessPass> AccessPasses` (`StartsAt`, `EndsAt`, `EndedAt`) to `ExportedChild`, filled through `AccountExportRows` like the other rows.
6. `pnpm api:generate`; commit the regenerated client.

## Tests to write (don't run; gate M7-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `AccessPasses/AccessPassRulesTests.cs` | `EndMustBeInTheFutureAndWithinAYear` | now and the past are invalid; 366 days is valid; 367 is not |
| | `ActiveUntilItEnds` | active before `EndsAt`; not at `EndsAt`; not when `EndedAt` is set |
| `Integration/AccessPassTests.cs` | `OpensRenewsAndEnds` | PUT → active; second PUT moves the end; DELETE → not active |
| | `NeedsThePassword` | wrong → 401; missing → 400; no row is added |
| | `AnotherParentGetsNotFound` | GET, PUT and DELETE → 404 |
| | `IsInTheDownloadAndDeletedWithTheChild` | listed in `/account/export`; no rows after the child is deleted |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → 0 warnings · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm --filter @dreamylearn/api-client typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Any screen, device links, the grown-up PIN, blocking `/sync` after a pass ends (finished lessons must still be saved), classes.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
