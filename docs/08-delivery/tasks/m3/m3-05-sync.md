---
category: delivery
title: "M3-05 Sync endpoint"
status: in-progress
updated: 2026-12-17
related:
  - 04-architecture/data-model.md
  - 04-architecture/overview.md
  - 05-policies/child-safety-and-privacy.md
  - 08-delivery/roadmap-tasks.md
id: M3-05
milestone: M3
feature: M3-FB
type: build
wave: 3
depends_on: [M3-03]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Sync/, api/src/DreamyLearn.Api/Data/Entities/Progress.cs, api/src/DreamyLearn.Api/Data/DreamyLearnDbContext.cs, api/src/DreamyLearn.Api/Data/Migrations/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Sync/, docs/04-architecture/data-model.md]
---

# M3-05 Sync endpoint

## Goal
`POST /sync` accepts a batch of progress events for one child, stores each event exactly once, merges them into `lesson_progress`, and returns the child's server-side changes since a cursor. The kids app (M3-08) calls it in the background; play never waits for it. All merge rules are **pure functions** and are unit-tested without a database; endpoint tests with PostgreSQL come with M3-09 (including "another family's child → 404").

## Contract (the full algorithm: implement exactly this)
Serialization is camelCase JSON (default). Serialized times are ISO-8601 UTC.

**Request** `SyncRequest(Guid ChildId, string? Since, IReadOnlyList<SyncEvent>? Events)`; `SyncEvent(Guid Id, string LessonId, int LessonVersion, string? ActivityId, string Type, JsonElement? Payload, DateTimeOffset OccurredAt)`. `LessonId` is the lesson **slug** (what the catalog and the client use), `Type` is `started | answered | completed`.

**Response** `SyncResponse(string Cursor, IReadOnlyList<LessonProgressDto> LessonProgress, IReadOnlyList<ChildRewardDto> Rewards, IReadOnlyList<RejectedEvent> Rejected)`; `LessonProgressDto(string LessonId, int BestStars, DateTimeOffset? CompletedAt, int Attempts)`; `ChildRewardDto(string RewardSlug, DateTimeOffset EarnedAt)`; `RejectedEvent(Guid Id, string Reason)`.

**Steps on the server**
1. **Authorize.** `ChildId` must belong to the parent in the token (`GetParentId()`); otherwise **404** (same answer for "does not exist" and "not yours").
2. **Shape limits.** `Events` null → treated as empty. More than **200** events → 400 `too_many_events`. Request bodies are capped at 256 KB (`Kestrel` `MaxRequestBodySize`, set in `Program.cs`).
3. **Validate each event** (`SyncEventValidator.Validate(event, now)` returns `null` or a reason string); an invalid event goes into `Rejected` and never fails the batch:
   - `Type` not in the three values → `invalid_type`.
   - `LessonVersion` < 1 → `invalid_version`.
   - `ActivityId` longer than 100 chars → `invalid_activity`.
   - `Payload` serialized longer than **2,048 bytes** → `payload_too_large`. A `completed` event needs `payload.stars` as an integer 0–3 → else `invalid_stars`. Other event types ignore `stars`.
   - `OccurredAt` earlier than `2024-01-01` → `invalid_time`. An `OccurredAt` more than 5 minutes in the future is **clamped to `now`** (a wrong device clock is not a reason to reject).
4. **Resolve lessons.** Load the lessons for the distinct slugs in the batch in one query (`Slug` in list). An unknown slug → `unknown_lesson` (rejected). The lesson's `Id` becomes `ProgressEvent.LessonId`.
5. **Deduplicate (idempotency).** Collapse repeated event ids inside the batch (keep the first). Load existing `ProgressEvent` ids for the batch in one query. For an id that already exists **for this child** → skip silently (it is a retry; it is not rejected and does not change progress again). For an id that exists for **another child** → `id_conflict` (rejected, and reveal nothing else).
6. **Store** the new events with `ReceivedAt = now` (one `now` for the whole request, `TimeProvider`-style: pass it in so tests control it) and `PayloadJson = payload ?? {}`.
7. **Merge** into `lesson_progress` with the pure `ProgressMerge.Apply(existing, newEvents)` per lesson. Only the **new** (non-duplicate, valid) events count:
   - `BestStars = max(existing, stars of each new completed event)`; never decreases.
   - `CompletedAt` = the earliest `OccurredAt` among existing and new `completed` events (a completion is never undone and never moves later); null if none.
   - `Attempts += number of new completed events`.
   - A lesson with only `started`/`answered` events creates no `lesson_progress` row.
   - `UpdatedAt = now` on every row that changed.
8. **Respond.** `LessonProgress`: this child's rows with `UpdatedAt >= Since` (all rows when `Since` is null; `Since` that does not parse as ISO-8601 → 400 `invalid_cursor`). `>=` (inclusive) is deliberate: a row committed late with an older timestamp is still delivered, and clients merge idempotently with the same max rule. `Rewards`: this child's `child_reward` rows with `EarnedAt >= Since` (rewards are not awarded yet; the list is empty until a later milestone). `Cursor` = the largest `UpdatedAt` among the returned progress rows, else `Since`, else `now`.
9. **One transaction** covers steps 5–7 (`SaveChangesAsync` once). A unique-violation on `progress_event.id` from two concurrent retries is caught (`DbUpdateException`, Postgres code `23505`) and the whole request is retried once; on a second failure return 409 `sync_conflict`.

**Edge cases to test or note:** empty batch (just returns changes); the same batch sent twice (second call stores nothing and returns the same progress); `completed` with stars 0 (counts as a completion, `BestStars` stays); two completions in one batch (max stars, attempts +2); event for a lesson version older than the catalog's (accepted: `LessonVersion` is recorded, not enforced); events arriving out of order (`CompletedAt` still the earliest).

## Files
| File | Purpose |
|---|---|
| `Data/Entities/Progress.cs` | add `UpdatedAt: DateTimeOffset` to `LessonProgress` |
| `Data/DreamyLearnDbContext.cs` | index `lesson_progress (child_id, updated_at)` |
| `Data/Migrations/` | `dotnet ef migrations add AddLessonProgressUpdatedAt --project api/src/DreamyLearn.Api --output-dir Data/Migrations` (generated, never hand-edited) |
| `Features/Sync/SyncContracts.cs` | the records above |
| `Features/Sync/SyncEventValidator.cs` | pure validation (step 3) |
| `Features/Sync/ProgressMerge.cs` | pure merge (step 7) |
| `Features/Sync/SyncEndpoints.cs` | `MapSyncEndpoints`: `POST /sync`, `.WithName("Sync")`, `RequireAuthorization()` |
| `Program.cs` | add exactly one line `app.MapSyncEndpoints();` after `app.MapChildEndpoints();`, and the 256 KB body limit |
| `api/tests/DreamyLearn.Api.Tests/Sync/SyncEventValidatorTests.cs`, `ProgressMergeTests.cs` | unit tests |
| `docs/04-architecture/data-model.md` | add `updated_at` to `lesson_progress`; replace the "Sync contract" bullets with a link-free summary of steps 5–8; bump `updated` |

## Tests to write (don't run; the feature's test gate runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `SyncEventValidatorTests.cs` | `AcceptsAValidCompletedEvent` | `null` (no rejection) |
| | `RejectsUnknownType` | `invalid_type` |
| | `RejectsCompletedWithoutStarsOrOutOfRange` | stars missing, `-1`, `4`, `"3"` (string) → `invalid_stars`; `0` and `3` pass |
| | `RejectsOversizedPayload` | > 2,048 bytes → `payload_too_large` |
| | `ClampsFutureTimeButRejectsAncientTime` | +1 h future event is accepted and clamped to `now`; `2023-12-31` → `invalid_time` |
| `ProgressMergeTests.cs` | `BestStarsNeverDecreases` | existing 3, new completion with 1 → 3 |
| | `TakesTheMaxStarsOfTheBatch` | completions with 1, 3, 2 → 3 |
| | `CompletedAtKeepsTheEarliest` | out-of-order events and an existing later value → earliest wins |
| | `AttemptsCountsOnlyNewCompletions` | 2 new completed events + 1 started → attempts +2 |
| | `StartedOnlyCreatesNoProgress` | returns `null` when there is no existing row and no completion |
| | `ZeroStarCompletionStillCompletes` | `CompletedAt` set, `BestStars` 0 |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet ef migrations script --idempotent --project api/src/DreamyLearn.Api` → exit 0 and the output contains `updated_at`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `python .claude/skills/project-docs/scripts/check_docs.py` → `OK`

## Out of scope
Awarding rewards, the client side (M3-08), endpoint tests against PostgreSQL (M3-09), rate limiting (M3-14), parent dashboard aggregates (M6), pack-version enforcement.

## Report (filled in by the sub-agent)
- **Summary:** `POST /sync` built per the Contract: shape limits, per-event validation (`SyncEventValidator`), idempotent storage, pure merge (`ProgressMerge`), inclusive `updated_at` cursor, one retry on `23505` then 409 `sync_conflict`. `lesson_progress.updated_at` added with migration and index. 256 KB body limit set in `Program.cs`.
- **Files changed:** `Features/Sync/{SyncContracts,SyncEventValidator,ProgressMerge,SyncEndpoints}.cs`; `Data/Entities/Progress.cs`; `Data/DreamyLearnDbContext.cs`; `Data/Migrations/*AddLessonProgressUpdatedAt*` (generated); `Program.cs`; `tests/.../Sync/SyncEventValidatorTests.cs`, `ProgressMergeTests.cs`; `docs/04-architecture/data-model.md`.
- **Static checks + results:**
  - `dotnet build api/DreamyLearn.slnx`: 0 Warning(s), 0 Error(s)
  - `dotnet ef migrations script --idempotent`: exit 0, output contains `updated_at` (2 matches)
  - `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0
  - `pnpm lint`: exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, the known M2 follow-up)
  - `pnpm format:check`: exit 0
  - `check_docs.py`: OK (97 docs valid)
- **Deviations from the card:**
  - `ProgressMerge.Apply` takes and returns a `ProgressState(BestStars, CompletedAt, Attempts)` record instead of the `LessonProgress` entity. The entity needs `ChildId`/`LessonId`, which the pure function would otherwise lack; the endpoint maps entity to state and back.
  - Cursor parsing uses `DateTimeOffset.TryParse` with InvariantCulture and AssumeUniversal, not a strict ISO-8601 parser.
  - Lesson slug lookup uses `GroupBy(slug).Min(Id)`, because `lesson.slug` is unique only per level, not globally.
- **Notes for the next agent:**
  - Not run (per card): unit tests. They compile in the solution build.
  - The migration adds `updated_at` as NOT NULL with no default. It fails on a DB that already has `lesson_progress` rows. Fine before first deploy; add a default or backfill if rows exist.
  - Endpoint tests against PostgreSQL belong to M3-09. Rate limiting is M3-14.
  - The retry path only covers `23505` on the SaveChanges of steps 5-7. The rejected list is rebuilt from validation rejections on retry.
