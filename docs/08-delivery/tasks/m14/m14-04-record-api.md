---
category: delivery
title: "M14-04 API: learning record for lessons and the Art corner"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-04
milestone: M14
feature: M14-FA
type: build
wave: 2
depends_on: [M14-00]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/data-model.md]
---

# M14-04 API: learning record for lessons and the Art corner

## Goal
The server keeps time and results per lesson, and Art corner time per day ([spec](../../../01-product/learning-record-spec.md)).

## Files
| File | Change |
|---|---|
| `Data/Entities/Progress.cs`, `DreamyLearnDbContext.cs` | `LessonPractice`; `ChildPlayDay` plus `ArtSeconds`, `Drawings` |
| migration `AddLearningRecord` | table, columns (default 0), backfill |
| `Features/Sync/LessonPracticeStore.cs` | adds new events to `lesson_practice` |
| `Features/Sync/SyncEventValidator.cs` | `ReadSeconds` |
| `Features/Sync/SyncContracts.cs`, `PlayDayRules.cs`, `PlayTimeStore.cs` | the two new day values |
| `Features/Summary/` | days with art; new endpoint |
| `Features/Account/AccountExportBuilder.cs` | both in the family's download |

## Contract
```csharp
public sealed record PlayDay(string? Date, int Seconds, int ArtSeconds = 0, int Drawings = 0);
public sealed record PlayDayDto(string Date, int Seconds, int ArtSeconds, int Drawings);
// GET /children/{id}/lesson-record, parent only, 404 for another parent's child
public sealed record LessonRecordDto(string LessonId, int Visits, int? Seconds, int Questions, int FirstTryCorrect,
    int BestStars, DateTimeOffset? CompletedAt, DateTimeOffset LastPlayedAt);
```
Event payloads (types stay `started`, `answered`, `completed`): `answered` `{ correct, attempt, seconds? }`, `completed` `{ stars, seconds? }`.

## Rules
- From **new** events only: `started` → visits + 1; `answered` with `attempt` 1 → questions + 1, and first try + 1 when right; `seconds` of both added; `last_played_at` = latest.
- `seconds` counts from 0 to 300. Missing, wrong or larger: 0, and the event is still accepted. Progress is never lost because of a bad time.
- Store events and practice in **one transaction**, and add in SQL (`ON CONFLICT … DO UPDATE SET seconds = lesson_practice.seconds + EXCLUDED.seconds`), so two devices at the same moment both count.
- `Seconds` is `null` for lessons with no timed event: the column is nullable and stays null until the first one.
- Backfill visits, questions, first tries and last played from `progress_event`.
- `ArtSeconds` ≤ `Seconds` and `Drawings` ≤ 200, else cut to that. Merge per day and source: the larger value of each, as today. Several devices: added up.
- No drawing data has a field anywhere: a drawing cannot be sent by mistake.

## Tests to write
| Test file | Asserts |
|---|---|
| `Sync/LessonPracticeTests.cs` | counting rules; seconds missing, -5, 301, text |
| `Integration/LessonRecordTests.cs` | same batch twice counts once; two devices at once; other parent → 404; linked device can send; not signed in → 401 |
| `Integration/PlayDayTests.cs` | art values merged and added up; older client without them |
| `Integration/AccountTests.cs` | in the download; gone after deleting the child |
| migration test | backfill of an existing child |

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report

Done 2026-12-25. 571 API tests pass; client generated again.
- The record is read by one query (`LessonRecordQuery`) for the parent's page and for the download.
- A time that is missing or impossible is left out. `seconds` stays empty until the first good one.
- The rows are always locked in the same order, so two syncs cannot block each other. Tested with eight at once.
