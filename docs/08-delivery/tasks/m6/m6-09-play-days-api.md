---
category: delivery
title: "M6-09 Daily play seconds in /sync"
status: in-progress
updated: 2026-12-18
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-09
milestone: M6
feature: M6-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Sync/PlayDayRules.cs, api/src/DreamyLearn.Api/Features/Sync/SyncContracts.cs, api/src/DreamyLearn.Api/Features/Sync/SyncEndpoints.cs, api/src/DreamyLearn.Api/Data/, api/tests/DreamyLearn.Api.Tests/Sync/, api/tests/DreamyLearn.Api.Tests/Integration/PlayDayTests.cs]
---

# M6-09 Daily play seconds in /sync

## Goal
`POST /sync` accepts an optional `playDay` (`date`, `seconds`) and stores it in a new `child_play_day` table with a max-merge, as in the [M6 spec](../../../01-product/m6-parent-area-spec.md#daily-play-time-feeds-the-dashboard-and-the-time-limit).

## Files
| File | Purpose |
|---|---|
| `Data/Entities/Progress.cs` | add `ChildPlayDay { ChildId, Day (DateOnly), Seconds (int), UpdatedAt }` |
| `Data/DreamyLearnDbContext.cs` | `DbSet<ChildPlayDay> ChildPlayDays`; table `child_play_day`, key `(ChildId, Day)`, FK to `ChildProfile` with `DeleteBehavior.Cascade` |
| `Data/Migrations/` | generated: `dotnet ef migrations add AddChildPlayDay --project api/src/DreamyLearn.Api` (do not hand-edit) |
| `Features/Sync/PlayDayRules.cs` | pure `Validate(PlayDay, DateTimeOffset now)` and `Merge(int existing, int sent)` |
| `Features/Sync/SyncContracts.cs` | `SyncRequest` gets a last optional parameter `PlayDay? PlayDay = null`; new `sealed record PlayDay(string? Date, int Seconds)` |
| `Features/Sync/SyncEndpoints.cs` | after `StoreAndMergeAsync` succeeds, upsert the play day; an invalid play day returns 400 `invalid_play_day` before anything is stored |
| `api/tests/DreamyLearn.Api.Tests/Sync/PlayDayRulesTests.cs` | unit tests |
| `api/tests/DreamyLearn.Api.Tests/Integration/PlayDayTests.cs` | integration tests (`[Trait("Category", "Integration")]`, copy the setup of `SyncTests.cs`) |

## Steps
1. `PlayDayRules.Validate(playDay, now)` returns `null` when valid, else `"invalid_play_day"`: `Date` must parse with `DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)`; `day` ≤ `DateOnly.FromDateTime(now.UtcDateTime).AddDays(1)` and ≥ today − 400 days; `Seconds` between 0 and 86400.
2. `PlayDayRules.Merge(existing, sent)` = `Math.Max(existing, sent)`.
3. In the endpoint: validate first (400 via the existing `Problem(...)` helper), then after the events are stored, load the row `(childId, day)`; insert it or raise `Seconds` with `Merge`, set `UpdatedAt = now`, `SaveChangesAsync`. A unique violation on insert uses the same retry path as events (reuse the existing `catch`).
4. No change to `SyncResponse`.
5. Generate the migration with the command above; check the generated file only creates `child_play_day` and its cascade FK.
6. Regeneration of `packages/api-client` is done once by gate M6-TA (`pnpm api:generate`), not here.

## Tests to write (don't run; gate M6-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `PlayDayRulesTests.cs` | `AcceptsTodayAndYesterday` | `Validate` returns null |
| | `RejectsBadDateFormat` | `"2026-1-5"`, `""`, `null` → `invalid_play_day` |
| | `RejectsFarFutureAndTooOld` | +2 days and −401 days rejected; +1 day and −400 days accepted |
| | `RejectsOutOfRangeSeconds` | −1 and 86401 rejected; 0 and 86400 accepted |
| | `MergeNeverLowers` | `Merge(600, 300) == 600`, `Merge(300, 600) == 600` |
| `PlayDayTests.cs` | `StoresPlayDayOnSync` | after a sync with `playDay`, the row exists with those seconds |
| | `LowerSecondsDoNotReplace` | second sync with fewer seconds keeps the larger value |
| | `InvalidPlayDayReturns400AndStoresNothing` | 400 `invalid_play_day`; no events stored from that request |
| | `PlayDayIsDeletedWithTheChild` | deleting the child removes its play-day rows |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Rewards (M6-10), the summary endpoint (M6-11), the kids app sending the value (M6-13), api-client regeneration (gate).

## Report (filled in by the sub-agent)
- **Summary:** `POST /sync` takes an optional `playDay { date, seconds }`. It is validated first (400 `invalid_play_day`, nothing stored), then upserted into the new `child_play_day` table with max-merge. Deleting a child cascades to its play days.
- **Files changed:** `Data/Entities/Progress.cs` (`ChildPlayDay`), `Data/DreamyLearnDbContext.cs` (DbSet and mapping), `Data/Migrations/20261218044920_AddChildPlayDay*.cs` and the model snapshot (generated), `Features/Sync/PlayDayRules.cs` (new), `Features/Sync/SyncContracts.cs`, `Features/Sync/SyncEndpoints.cs`, tests `Sync/PlayDayRulesTests.cs` and `Integration/PlayDayTests.cs` (new, not run).
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx`: 0 warnings, 0 errors. `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0. `pnpm lint`: exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched). `pnpm format:check`: exit 0.
- **Deviations from the card:**
  - The worktree had no `node_modules` or restored NuGet assets, so I ran `pnpm install --frozen-lockfile` (lockfile unchanged) and `dotnet restore` before `dotnet ef migrations add`.
  - `PlayDayTests` posts its own JSON body because `ApiTestClient.SyncAsync` has no `playDay` parameter and that file is not in `owns`.
  - `DateTimeOffset.ToString` in the test uses `CultureInfo.InvariantCulture` (CA1305 is an error in this build).
- **Notes for the next agent:** `PlayDayRules.ParseDay` is public so later cards (summary, export) can read the same date format. The `/sync` play-day upsert runs in the same retry block as events. The OpenAPI and api-client regeneration is left to gate M6-TA.
