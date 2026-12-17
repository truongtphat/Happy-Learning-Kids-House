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

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
