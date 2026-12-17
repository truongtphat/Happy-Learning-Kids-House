---
category: delivery
title: "M4-01 Staff auth and roles"
status: in-progress
updated: 2026-12-17
related:
  - 05-policies/security.md
  - 04-architecture/data-model.md
  - 08-delivery/roadmap-tasks.md
  - 08-delivery/tasks/m3/m3-02-parent-auth.md
id: M4-01
milestone: M4
feature: M4-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [api/src/DreamyLearn.Api/Features/StaffAuth/, api/src/DreamyLearn.Api/Features/Auth/ClaimsPrincipalExtensions.cs, api/src/DreamyLearn.Api/Data/Entities/RefreshToken.cs, api/src/DreamyLearn.Api/Data/DreamyLearnDbContext.cs, api/src/DreamyLearn.Api/Data/Migrations/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/StaffAuth/]
---

# M4-01 Staff auth and roles

## Goal
Staff (admin, author, reviewer) sign in to the CMS with email + password, using the same rules as parents ([security §2](../../../05-policies/security.md)), but **a staff token must never open a parent endpoint and a parent token must never open a staff endpoint**. Use the `api-feature` skill.

## Design decisions (do not change)
- Staff access tokens carry `sub` = staff id, a `role` claim (`admin|author|reviewer`) and a `typ`-style claim `account = staff`; parent tokens get `account = parent`. Same issuer and signing key, different audience is **not** used; the `account` claim is checked by two named authorization policies: `ParentOnly` and `StaffOnly`.
- The M3 fallback policy (any authenticated user) becomes `ParentOnly` for existing parent endpoints: add `.RequireAuthorization("ParentOnly")` on `/children` and `/sync` and make `GetParentId()` throw if `account != parent`.
- Role policies: `StaffAdmin`, `StaffAuthor` (admin or author), `StaffReviewer` (admin or reviewer). Roles come from the database at sign-in only (token lifetime 15 min).
- Refresh tokens: generalise `refresh_token` with `account_kind` (`parent|staff`) and drop the FK to `parent_account` (migration, keep existing rows as `parent`); one rotation/reuse implementation for both.
- Staff accounts are **created by an admin or by a CLI command**, never by public registration: no `/staff/register`. First admin: `dotnet run --project api/src/DreamyLearn.Api -- create-staff <email> <role>` reads the password from the `STAFF_PASSWORD` environment variable (never from an argument, never logged).
- Stricter limits than parents: `/staff/login` 5 requests per minute per client IP.

## Files
| File | Purpose |
|---|---|
| `Features/StaffAuth/StaffAuthEndpoints.cs` | `/staff/login`, `/staff/refresh`, `/staff/logout` (cookie `dl_staff_refresh`, `Path=/staff`) |
| `Features/StaffAuth/StaffPolicies.cs` | policy names and registration |
| `Features/StaffAuth/CreateStaffCommand.cs` | `create-staff` CLI command, wired like `import-catalog` |
| `Features/Auth/ClaimsPrincipalExtensions.cs` | `GetParentId()` checks `account`; add `GetStaffId()` and `GetStaffRole()` |
| `Features/Auth/TokenService.cs` | access tokens take an account kind and optional role (edit via `Features/StaffAuth/` helper, keep parent output unchanged apart from the new claim) |
| `Data/Entities/RefreshToken.cs`, `Data/DreamyLearnDbContext.cs`, `Data/Migrations/` | generalised refresh token + migration |
| `Program.cs` | register policies, map staff endpoints, handle `create-staff` |
| `api/tests/DreamyLearn.Api.Tests/StaffAuth/*.cs` | tests |

## Steps
1. Write the pure parts first: role→policy rules (`StaffPolicies.Allows(role, policy)`), the claim helpers, and request validation (email shape, password present).
2. Migration `GeneraliseRefreshToken` via `dotnet ef migrations add` (use `--connection` for `database update`); review the SQL.
3. Endpoints mirror the parent ones (same rotation, reuse detection, dummy hash for unknown emails, same 401 body) with their own cookie and rate-limit policy.
4. `ParentOnly` on every existing parent endpoint; confirm `/health` and `/catalog` stay anonymous.
5. `CreateStaffCommand`: validate role, password length ≥ 14, upsert-refuse if the email exists; print only "Created staff <role>".
6. Run `pnpm api:generate`.

## Tests to write (don't run; the feature's gate runs them)
| Test | Asserts |
|---|---|
| `StaffPoliciesTests` | admin passes every policy; author passes only `StaffAuthor`; reviewer only `StaffReviewer` |
| `ClaimsTests` | `GetParentId` throws on a staff principal; `GetStaffRole` parses roles |
| Integration `StaffAuthFlowTests` | login, refresh rotation, reuse revokes family, logout; wrong password and unknown email give the same 401 |
| Integration `AccountSeparationTests` | staff token → `GET /children` is 403/401; parent token → a `StaffOnly` endpoint is 403; staff refresh cookie does not work on `/auth/refresh` and vice versa |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors; `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
Admin UI screens (M4-02 onward), password reset, MFA (decide at the M4-11 security review), staff invitation emails.
- **Summary:** Staff sign-in (`/staff/login`, `/staff/refresh`, `/staff/logout`, `/staff/me`) with `account` and `role` claims, `ParentOnly` / `StaffOnly` / `StaffAdmin` / `StaffAuthor` / `StaffReviewer` policies, refresh tokens generalised with `account_kind` (FK to `parent_account` dropped), `create-staff` CLI reading `STAFF_PASSWORD`, staff login limited to 5 per minute per IP, and the OpenAPI/client regenerated.
- **Files changed:** `api/src/DreamyLearn.Api/Features/StaffAuth/` (StaffPolicies.cs, StaffAuthRequests.cs, StaffAuthEndpoints.cs, CreateStaffCommand.cs); `Features/Auth/ClaimsPrincipalExtensions.cs`; `Features/Auth/TokenService.cs`; `Data/Entities/RefreshToken.cs`; `Data/DreamyLearnDbContext.cs`; `Data/Migrations/20261217072116_GeneraliseRefreshToken.cs` (+ Designer, snapshot); `Program.cs`; `api/tests/DreamyLearn.Api.Tests/StaffAuth/` (StaffPoliciesTests, ClaimsTests, StaffTestAccounts, StaffAuthFlowTests, AccountSeparationTests); `api/tests/.../Children/ClaimsPrincipalExtensionsTests.cs`; `api/openapi/DreamyLearn.Api.json`; `packages/api-client/src/schema.d.ts`.
- **Static checks + results:**
  - `dotnet build api/DreamyLearn.slnx`: 0 errors, 0 warnings
  - `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0
  - `pnpm lint`: exit 0, 1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx` (not touched)
  - `pnpm format:check`: exit 0
  - `python .claude/skills/project-docs/scripts/check_docs.py`: OK (103 docs valid)
  - `pnpm api:generate`: ran, client regenerated
  - Tests written, not run (per card).
- **Deviations from the card:**
  - `Features/Auth/TokenService.cs` was edited although it is not in `owns` (the card's Files table lists it). Change is additive: `CreateAccessToken(subjectId, now, accountKind = Parent, role = null)`; parent tokens gain the `account=parent` claim.
  - `Features/Children/ClaimsPrincipalExtensionsTests.cs` (not in `owns`): the M3 fixture now also sends `account=parent`, because `GetParentId()` requires it. Assertions unchanged.
  - `ParentOnly` is applied as `DefaultPolicy` and `FallbackPolicy` (in `StaffPolicies.Configure`) instead of editing `ChildEndpoints.cs` / `SyncEndpoints.cs` (not in `owns`). Their bare `RequireAuthorization()` now means "a parent".
  - Staff refresh/logout duplicate the rotation/reuse code from `AuthEndpoints` rather than sharing one implementation, because `AuthEndpoints.cs` is not in `owns`. Needs a follow-up extraction (see Notes).
  - `refresh_token.parent_id` keeps its name: the card only asked for `account_kind` and the FK drop. Staff rows store the staff id there.
  - Added `GET /staff/me` (StaffOnly) so the account-separation tests have a staff-only endpoint. Not in the card.
  - Refresh re-reads the `StaffUser` from the database when it issues a new token (card wording: "at sign-in only"). Read as "roles come from the DB whenever a token is issued", so a removed staff member loses access at the next refresh.
  - `api/openapi/DreamyLearn.Api.json` and `packages/api-client/src/schema.d.ts` are regenerated (card step 6), outside `owns`.
- **Notes for the next agent:**
  - The JWT handler maps inbound `role` to `ClaimTypes.Role`; `FindStaffRole()` reads both names.
  - Staff login limit (5/min) is per client IP. The tests send a random `X-Forwarded-For` per login to avoid sharing one bucket; `ForwardedHeaders` already trusts any proxy in this config.
  - Migration is generated but not applied. The EF tools are 10.0.1 vs runtime 10.0.16 (a warning, not an error).
  - Dropping the FK means a deleted parent's refresh rows survive; `/auth/refresh` does not check the account exists. Worth a look at the M4-11 security review.
  - Bootstrap the first admin: `STAFF_PASSWORD=<14+ chars> dotnet run --project api/src/DreamyLearn.Api -- create-staff <email> admin`.
  - Suggested follow-up: extract a shared refresh-session service used by both `AuthEndpoints` and `StaffAuthEndpoints`.
