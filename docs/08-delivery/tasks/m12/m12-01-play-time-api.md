---
category: delivery
title: "M12-01 API: play time per device and days played offline"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/data-model.md
  - 05-policies/privacy-notice.md
id: M12-01
milestone: M12
feature: M12-FA
type: build
wave: 2
depends_on: [M12-00]
model: main
owns: [api/src/DreamyLearn.Api/Features/Sync/, api/src/DreamyLearn.Api/Features/Summary/, api/src/DreamyLearn.Api/Features/Account/, api/src/DreamyLearn.Api/Data/, packages/api-client/]
---

# M12-01 API: play time per device and days played offline

## Goal
The adult sees the real time in the app: devices are added up, and days played offline arrive later.

## Contract
```csharp
// SyncRequest: PlayDay is replaced (nothing is deployed, so no old app sends it)
PlayTime? PlayTime
public sealed record PlayTime(Guid SourceId, string? Today, IReadOnlyList<PlayDay>? Days);

// SyncResponse gets
PlayedElsewhere PlayedElsewhere
public sealed record PlayedElsewhere(string Date, int Seconds); // the child's other sources on `Today`
```

## Files
| File | Change |
|---|---|
| `Data/Entities/Progress.cs`, `Data/DreamyLearnDbContext.cs` | `ChildPlayDay.SourceId`; key `(child_id, day, source_id)` |
| `Data/Migrations/` | `dotnet ef migrations add AddPlayDaySource --project api/src/DreamyLearn.Api`; old rows get the empty id. Review the SQL |
| `Features/Sync/SyncContracts.cs`, `PlayDayRules.cs`, `SyncEndpoints.cs` | The contract and rules below |
| `Features/Sync/PlayTimeStore.cs` (new) | Saving and `PlayedElsewhere`; moves play time out of the long endpoint file |
| `Features/Summary/SummaryBuilder.cs` | Window 28 days; sources of a day are added up, at most 86400 seconds |
| `Features/Account/` | The download lists every row: date, source id, seconds |
| `packages/api-client/` | `pnpm api:generate` |

## Rules
- Same child, day and source: keep the larger number, so a repeated sync never counts twice.
- **An invalid day is skipped; it never fails the sync.** Today one bad day (a device with a wrong clock) answers 400 and would block that device's progress for as long as it is sent.
- More than 31 days in one request → 400 `too_many_play_days`. More than 20 sources for one child and day: further ones are ignored.
- `Today` goes through `PlayDayRules.LocalToday`. Without `PlayTime`, `PlayedElsewhere` is UTC today with every source.
- `/device/sync` uses the same code and needs no extra rights.

## Tests to write
| Test file | Asserts |
|---|---|
| `Sync/PlayDayRulesTests.cs` | valid and invalid days are separated; total is capped |
| `Summary/SummaryBuilderTests.cs` | 28 entries, zeros filled, two sources added |
| `Integration/PlayDayTests.cs` | two sources add up; a retry does not; three offline days in one sync; a bad day is skipped **and the events are stored** (replaces the test that expects 400); 32 days → 400; `PlayedElsewhere` leaves out the caller; rows go with the child |
| `Integration/AccessTests.cs` | a linked device gets `PlayedElsewhere` for its own child |
| `Account/AccountExportBuilderTests.cs`, `Integration/SummaryTests.cs` | new shapes |

## Docs in this card
`data-model.md`; the table in `privacy-notice.md`: "a random number per child and device, so time on several devices can be added up".

## Static checks
- `dotnet build api/DreamyLearn.slnx` → 0 warnings · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0

## Out of scope
Deleting old days; live "online now" status; IP addresses, device names or models.

## Report

Done 2026-12-23. All API tests pass (125 integration, 274 unit), no build warnings, formatting clean.

- `invalid_play_day` no longer exists as an error code; the app never used it.
- A day sent twice in one request counts once, with the larger number.
- `data-model.md` did not list `child_play_day` at all, and showed the access tables under "anonymous totals"; both fixed.
- The app's sync code does not compile against the new client until M12-04.
