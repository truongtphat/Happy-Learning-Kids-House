---
category: delivery
title: "M3-03 Child profiles and picture-PIN"
status: in-progress
updated: 2026-12-17
related:
  - 04-architecture/data-model.md
  - 05-policies/child-safety-and-privacy.md
  - 05-policies/security.md
  - 08-delivery/roadmap-tasks.md
id: M3-03
milestone: M3
feature: M3-FB
type: build
wave: 3
depends_on: [M3-02]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Children/, api/src/DreamyLearn.Api/Features/Auth/ClaimsPrincipalExtensions.cs, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Children/]
---

# M3-03 Child profiles and picture-PIN

## Goal
A signed-in parent manages their children's profiles (nickname, avatar, birth year, locale, voices) and can set an optional **picture-PIN** (three pictures from a fixed set of eight) that the kids app asks for before a profile opens. Every query is filtered by the parent's id from the access token, so a parent can never see or change another family's child. No schema change: `child_profile` already has every column. Validation and the PIN rules are pure functions, unit-tested without a database; endpoint tests with PostgreSQL come with M3-09.

## Files
| File | Purpose |
|---|---|
| `Features/Auth/ClaimsPrincipalExtensions.cs` | `GetParentId(this ClaimsPrincipal)` |
| `Features/Children/ChildRequests.cs` | request/response records + `ChildRequestValidator` (pure) |
| `Features/Children/PicturePin.cs` | PIN validation + normalization (pure) |
| `Features/Children/ChildEndpoints.cs` | `MapChildEndpoints` |
| `Program.cs` | add exactly one line `app.MapChildEndpoints();` after `app.MapAuthEndpoints();` |
| `api/tests/DreamyLearn.Api.Tests/Children/ChildRequestValidatorTests.cs`, `PicturePinTests.cs`, `ClaimsPrincipalExtensionsTests.cs` | unit tests |

## Steps
1. **`GetParentId`:** returns the `Guid` from the `sub` claim (fall back to `ClaimTypes.NameIdentifier`); throws `UnauthorizedAccessException` if it is missing or not a Guid.
2. **Records** (`namespace DreamyLearn.Api.Features.Children`, `sealed record`):
   - `CreateChildRequest(string? Nickname, string? AvatarId, int BirthYear, string? UiLocale, Guid? VoiceEnId, Guid? VoiceViId, bool AutoVoice)`
   - `UpdateChildRequest`: same fields (full replacement, no partial update).
   - `ChildResponse(Guid Id, string Nickname, string AvatarId, int BirthYear, string UiLocale, Guid? VoiceEnId, Guid? VoiceViId, bool AutoVoice, bool HasPin)` (never returns the hash).
   - `SetPinRequest(string[]? Pictures)` and `VerifyPinRequest(string[]? Pictures)`.
3. **`ChildRequestValidator.Validate(request, int currentYear)`** returns error codes (`IReadOnlyList<string>`, same style as `AuthRequestValidator`): `invalid_nickname` (trimmed length 1–40, no control characters), `invalid_avatar` (matches `^[a-z0-9-]{1,40}$`), `invalid_birth_year` (`currentYear - 14` ≤ year ≤ `currentYear - 3`), `invalid_locale` (`en` or `vi`). Voice ids are checked against `voice` rows in the endpoint (`invalid_voice` when the id does not exist or is inactive).
4. **`PicturePin`:** the eight picture ids are the constant array `["sun","moon","star","cloud","tree","fish","bird","flower"]`. `Validate(string[]? pictures)` returns `true` only for exactly 3 entries, each in the set (repeats allowed). `Normalize(pictures)` joins them with `-` (e.g. `sun-sun-tree`); this string is what gets hashed with the existing `PasswordHasher<ParentAccount>`-style hasher: inject `PasswordHasher<ChildProfile>`. In `Program.cs` register it with `builder.Services.AddSingleton<PasswordHasher<ChildProfile>>();` right after the existing `PasswordHasher<ParentAccount>` line (the only other `Program.cs` change).
5. **Endpoints** (group `/children`, `RequireAuthorization()`; every handler takes `ClaimsPrincipal user` and uses `user.GetParentId()`):
   - `GET /children` → the parent's children ordered by `CreatedAt`.
   - `POST /children` → validate, max **6 children per parent** (else 409 `child_limit`), create with `Id = Guid.NewGuid()`, `CreatedAt = UtcNow`, return 201 + `ChildResponse`.
   - `PUT /children/{id}` → replace fields; 404 when the child does not exist **or belongs to another parent** (same response, so ids can't be probed).
   - `DELETE /children/{id}` → 204 (cascade removes progress); 404 as above.
   - `PUT /children/{id}/pin` (body `SetPinRequest`) → validate, store the hash in `PicturePinHash`, 204. `DELETE /children/{id}/pin` → clear it, 204.
   - `POST /children/{id}/pin/verify` (body `VerifyPinRequest`) → 204 on match, 401 `invalid_pin` otherwise (also when no PIN is set: respond 204 when the child has no PIN so the app can open the profile). Rate limiting for this route is added in M3-14.
   - Errors use the same `ProblemDetails` shape as auth (`errors: [codes]`). Never log nicknames or pictures.
6. Add `.WithName(...)` to every endpoint (`ListChildren`, `CreateChild`, `UpdateChild`, `DeleteChild`, `SetChildPin`, `ClearChildPin`, `VerifyChildPin`) for the OpenAPI client.

## Tests to write (don't run; the feature's test gate runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `ChildRequestValidatorTests.cs` | `AcceptsAValidChild` | no errors |
| | `RejectsEmptyAndLongNicknames` | `""`, `"   "` and 41 chars → `invalid_nickname`; 40 chars passes |
| | `RejectsBadAvatarId` | `"Bad Avatar!"` → `invalid_avatar` |
| | `RejectsBirthYearsOutsideTheKidRange` | `currentYear - 2` and `currentYear - 15` → `invalid_birth_year` |
| | `RejectsUnknownLocale` | `"fr"` → `invalid_locale` |
| `PicturePinTests.cs` | `AcceptsThreePicturesFromTheSet` | `["sun","moon","star"]` valid |
| | `RejectsWrongLengthOrUnknownPictures` | 2 pictures, 4 pictures, `null`, `["sun","moon","dog"]` invalid |
| | `NormalizeJoinsWithDashes` | `sun-moon-star` |
| `ClaimsPrincipalExtensionsTests.cs` | `ReadsTheParentIdFromSub` | returns the Guid |
| | `ThrowsWhenTheClaimIsMissing` | `UnauthorizedAccessException` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `python .claude/skills/project-docs/scripts/check_docs.py` → `OK`

## Out of scope
PIN attempt rate limiting and lockout (M3-14), progress deletion beyond the cascade, export (M6), any client code (M3-07), avatar images, a schema change.

## Report (filled in by the sub-agent)
- **Summary:** Child profile CRUD (`/children`), picture-PIN set/clear/verify, parent-scoped queries via `GetParentId()`, pure validators and unit tests added. Branch merged with milestone/m3 before starting.
- **Files changed:** `api/src/DreamyLearn.Api/Features/Auth/ClaimsPrincipalExtensions.cs`, `api/src/DreamyLearn.Api/Features/Children/{ChildRequests,PicturePin,ChildEndpoints}.cs`, `api/src/DreamyLearn.Api/Program.cs`, `api/tests/DreamyLearn.Api.Tests/Children/{ChildRequestValidatorTests,PicturePinTests,ClaimsPrincipalExtensionsTests}.cs`.
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx` 0 Warning(s) 0 Error(s); `dotnet format api/DreamyLearn.slnx --verify-no-changes` exit 0; `pnpm lint` exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not in owns); `pnpm format:check` pass; `check_docs.py` OK (97 docs).
- **Deviations from the card:** Added `using DreamyLearn.Api.Features.Children;` to Program.cs (needed for the call). `ChildRequestValidator.Validate` has one overload per request record (Create and Update) because the card's single signature cannot take both types. Invalid PIN pictures on set return 400 `invalid_pin`. Voice check requires both ids to exist and be `Active`.
- **Notes for the next agent:** Tests not run (per card). Rate limiting belongs to M3-14. Client code (M3-07) must call `HasPin`, not a hash.


