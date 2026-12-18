---
category: delivery
title: "M6-12 Account export and delete"
status: in-progress
updated: 2026-12-18
related:
  - 01-product/m6-parent-area-spec.md
  - 05-policies/child-safety-and-privacy.md
  - 08-delivery/roadmap-tasks.md
id: M6-12
milestone: M6
feature: M6-FA
type: build
wave: 2
depends_on: [M6-09]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Account/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Account/, api/tests/DreamyLearn.Api.Tests/Integration/AccountTests.cs]
---

# M6-12 Account export and delete

## Goal
A signed-in parent can download all the family's data and delete the account ([spec](../../../01-product/m6-parent-area-spec.md#data-export-and-delete); the privacy policy promises both).

## Files
| File | Purpose |
|---|---|
| `Features/Account/AccountContracts.cs` | `DeleteAccountRequest(string? Password)` and the export records |
| `Features/Account/AccountExportBuilder.cs` | pure: entities in, export record out |
| `Features/Account/AccountEndpoints.cs` | `MapAccountEndpoints`: group `/account`, `.RequireAuthorization()` |
| `Program.cs` | one line `app.MapAccountEndpoints();` (M6-11 adds one line here too: keep both when merging) |
| tests | see below |

## Steps
1. `GET /account/export` (`WithName("ExportAccount")`) → 200 JSON: `{ exportedAt, account: { email, uiLocale, consentAt, createdAt }, children: [ { id, nickname, avatarId, birthYear, uiLocale, autoVoice, hasPicturePin, createdAt, lessonProgress: [ { lessonId (slug), bestStars, completedAt, attempts } ], playDays: [ { date, seconds } ], rewards: [ { slug, earnedAt } ] } ] }`. **Never** include `PasswordHash`, `PicturePinHash` (only the boolean `hasPicturePin`), refresh tokens or progress events. Set `Content-Disposition: attachment; filename="dreamylearn-export.json"` and `Cache-Control: no-store`.
2. `DELETE /account` (`WithName("DeleteAccount")`) with body `DeleteAccountRequest`: missing password → 400 `missing_credentials`; wrong password → 401 (reuse the password check and the rate-limit policy that `/auth/login` uses in `AuthEndpoints`; read it first and reuse its helper rather than copying logic). Right password: in one transaction revoke the parent's refresh tokens (mark revoked or delete, same as `/auth/logout` does) and remove the `ParentAccount`; children, progress events, lesson progress, play days and rewards go by cascade (check each FK is `Cascade`; if `progress_event` is `Restrict` for children, add the cascade through a generated migration `dotnet ef migrations add CascadeChildData`). Return 204.
3. The export builder takes plain lists so it is unit-tested without a database.

## Tests to write (don't run; gate M6-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `Account/AccountExportBuilderTests.cs` | `NeverContainsSecrets` | the serialized JSON contains no `passwordHash`, `picturePinHash` or the hash values |
| | `ListsEachChildWithProgress` | two children → two entries with their own progress, play days and rewards |
| | `HasPicturePinIsBoolean` | true when a hash is set, false otherwise |
| `Integration/AccountTests.cs` | `ExportRequiresLogin` | 401 without a token |
| | `ExportOnlyOwnData` | another parent's child is absent |
| | `DeleteWithWrongPasswordKeepsAccount` | 401 and the account still exists |
| | `DeleteRemovesEverything` | 204; parent, children, progress events, lesson progress, play days and rewards are gone; the old access token no longer works on `/children` |
| | `DeleteRequiresPassword` | 400 `missing_credentials` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The settings screen (M6-03), emailing the export, a grace period before deletion, `child_play_day` (M6-09 adds the table and tests its cascade).

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
