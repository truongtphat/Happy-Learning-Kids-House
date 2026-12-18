---
category: delivery
title: "M6-11 Child summary endpoint for the dashboard"
status: in-progress
updated: 2026-12-18
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-11
milestone: M6
feature: M6-FA
type: build
wave: 2
depends_on: [M6-09]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Summary/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Summary/, api/tests/DreamyLearn.Api.Tests/Integration/SummaryTests.cs]
---

# M6-11 Child summary endpoint for the dashboard

## Goal
`GET /children/{id}/summary` returns what the parent dashboard shows ([spec](../../../01-product/m6-parent-area-spec.md#parent-dashboard)). Only the signed-in parent's own children; another parent's child returns 404.

## Files
| File | Purpose |
|---|---|
| `Features/Summary/SummaryResponse.cs` | records |
| `Features/Summary/SummaryBuilder.cs` | pure functions that build each part from plain lists (no database) |
| `Features/Summary/SummaryEndpoints.cs` | `MapSummaryEndpoints`: ownership check (copy the one in `SyncEndpoints.SyncProgress`), the queries, `.RequireAuthorization()`, `.WithName("GetChildSummary")`, `.Produces<SummaryResponse>(200)`, `.ProducesProblem(404)` |
| `Program.cs` | one line `app.MapSummaryEndpoints();` (M6-12 adds one line here too: keep both when merging) |
| tests | see below |

## Steps
1. Records (camelCase JSON by default): `SummaryResponse(SummaryTotals Totals, IReadOnlyList<PlayDayDto> PlayDays, IReadOnlyList<SkillDto> Skills, IReadOnlyList<RecentLessonDto> Recent)`; `SummaryTotals(int LessonsCompleted, int Stars, int Attempts)`; `PlayDayDto(string Date, int Seconds)`; `SkillDto(string Framework, string Code, int LessonsCompleted, int LessonsTotal)`; `RecentLessonDto(string LessonId, int Stars, DateTimeOffset CompletedAt)`.
2. Totals: from the child's `lesson_progress`: `LessonsCompleted` = rows with `CompletedAt != null`; `Stars` = sum of `BestStars`; `Attempts` = sum of `Attempts`.
3. `SummaryBuilder.PlayDays(IEnumerable<(DateOnly Day, int Seconds)> rows, DateOnly today)` returns exactly 7 entries, oldest first, `today − 6 … today`, `Date` formatted `yyyy-MM-dd`, zeros where no row.
4. Skills: join `lesson_curriculum` and `curriculum_tag` for lessons that have a published version (`CurrentPublishedVersion != null`); `LessonsTotal` = such lessons per tag; `LessonsCompleted` = those the child completed. Order by `Framework` then `Code`.
5. Recent: the 5 most recent `lesson_progress` rows with `CompletedAt` by `CompletedAt` descending; `LessonId` = lesson `Slug` (join `Lesson`).
6. All reads use `AsNoTracking`. No writes.

## Tests to write (don't run; gate M6-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `Summary/SummaryBuilderTests.cs` | `PlayDaysAlwaysSevenEntriesOldestFirst` | 7 entries, first is today − 6, last is today |
| | `PlayDaysFillZeros` | days without rows are 0, days with rows keep seconds |
| | `PlayDaysIgnoresRowsOutsideTheWindow` | an 8-day-old row is not in the output |
| `Integration/SummaryTests.cs` | `ReturnsTotalsForOwnChild` | totals match seeded progress |
| | `OtherParentsChildIsNotFound` | 404 |
| | `RequiresLogin` | 401 without a token |
| | `SkillsCountPublishedLessonsOnly` | a tag on an unpublished lesson is not counted in `lessonsTotal` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The dashboard screen (M6-01), api-client regeneration (gate), per-day lesson lists, comparisons between children.

## Report (filled in by the sub-agent)
- **Summary:** `GET /children/{id}/summary` added as a vertical slice (records, pure builder, endpoint). Ownership check copied from `SyncProgress`; 404 for another parent's child; RequireAuthorization gives 401 without a token.
- **Files changed:** `api/src/DreamyLearn.Api/Features/Summary/{SummaryResponse,SummaryBuilder,SummaryEndpoints}.cs` (new), `api/src/DreamyLearn.Api/Program.cs` (using + `app.MapSummaryEndpoints();`), `api/tests/DreamyLearn.Api.Tests/Summary/SummaryBuilderTests.cs` (new), `api/tests/DreamyLearn.Api.Tests/Integration/SummaryTests.cs` (new). Tests written, not run.
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx` 0 Warning(s), 0 Error(s). `dotnet format api/DreamyLearn.slnx --verify-no-changes` exit 0. `pnpm lint` exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched). `pnpm format:check` exit 0.
- **Deviations from the card:** `SummaryBuilder.Totals(IEnumerable<LessonProgress>)` was added (the card lists only PlayDays/Skills builders); Totals is pure, so it fits the same rule. Program.cs also needed `using DreamyLearn.Api.Features.Summary;`.
- **Notes for the next agent:** Program.cs now has the Summary using and the `MapSummaryEndpoints` line; M6-12 must keep both when merging. `SkillsCountPublishedLessonsOnly` adds a unique-framework tag to the shared test DB; it asserts only on its own framework.
