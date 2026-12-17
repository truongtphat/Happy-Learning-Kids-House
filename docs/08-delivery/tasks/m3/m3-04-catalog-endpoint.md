---
category: delivery
title: "M3-04 Catalog endpoint"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/lesson-pack-format.md
  - 08-delivery/roadmap-tasks.md
id: M3-04
milestone: M3
feature: M3-FA
type: build
wave: 2
depends_on: [M3-01]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Catalog/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Catalog/]
---

# M3-04 Catalog endpoint

## Goal
`GET /catalog` returns the public catalog (islands → levels → published lessons) in exactly the JSON shape the kids app already validates (`catalogSchema` in `packages/lesson-schema/src/catalog.ts`; format in [pack format](../../../03-content/lesson-pack-format.md#pack-manifest-and-catalog)). The mapping from database rows to JSON is a pure function, so it is unit-tested without a database; endpoint-level tests come with M3-09 (Testcontainers).

## Files
| File | Purpose |
|---|---|
| `Features/Catalog/CatalogResponse.cs` | response records |
| `Features/Catalog/CatalogMapper.cs` | pure mapping: entities → response |
| `Features/Catalog/CatalogEndpoints.cs` | `MapCatalogEndpoints` + the query |
| `Program.cs` | add exactly one line `app.MapCatalogEndpoints();` after `app.MapHealthEndpoints();` (M3-02 adds one line here too: keep both when merging) |
| `api/tests/DreamyLearn.Api.Tests/Catalog/CatalogMapperTests.cs` | unit tests |

## Steps
1. **Records** (`namespace DreamyLearn.Api.Features.Catalog`, `sealed record`, JSON is camelCase by default):
   - `LocalizedTextResponse(string En, string Vi)`
   - `CatalogLessonResponse(string LessonId, int Version, LocalizedTextResponse Title)`
   - `CatalogLevelResponse(string Id, LocalizedTextResponse Title, IReadOnlyList<CatalogLessonResponse> Lessons)`
   - `CatalogIslandResponse(string Id, string Status, IReadOnlyList<CatalogLevelResponse> Levels)`; `Status` is `"live"` or `"coming_soon"`.
   - `CatalogResponse(int SchemaVersion, IReadOnlyList<CatalogIslandResponse> Islands)`.
2. **`CatalogMapper.ToResponse(IEnumerable<Island> islands)`** (islands loaded with `Levels` and their `Lessons`):
   - islands ordered by `Sort`; island `Id` = `Slug`; `Status` mapped from `IslandStatus` (`Live` → `"live"`, `ComingSoon` → `"coming_soon"`);
   - levels ordered by `Sort`; level `Id` = `Level.Id.ToString("N")`;
   - a lesson is included only if `CurrentPublishedVersion` is not null; ordered by `Sort`; `LessonId` = `Slug`, `Version` = `CurrentPublishedVersion`;
   - a level with no included lessons is dropped; a `coming_soon` island keeps `Levels = []`; a `live` island with no levels stays in the list with `Levels = []`;
   - localized titles/names are parsed from the `TitleJson` (`{"en":…,"vi":…}`) with `System.Text.Json`; invalid JSON → `InvalidOperationException` with a message naming the entity id.
   - `SchemaVersion` is always `1`.
3. **Endpoint:** `endpoints.MapGet("/catalog", async (DreamyLearnDbContext db, CancellationToken cancellationToken) => { var islands = await db.Islands.AsNoTracking().Include(i => i.Levels).ThenInclude(l => l.Lessons).ToListAsync(cancellationToken); return TypedResults.Ok(CatalogMapper.ToResponse(islands)); }).WithName("GetCatalog").AllowAnonymous();` The catalog is public content (no child data), so it is the one data endpoint without login. Add `Cache-Control: public, max-age=300` through `.AddEndpointFilter` or a header write in the handler (`HttpContext` parameter).

## Tests to write (don't run; the feature's test gate runs them)
Build entities in memory (`new Island { … }`); no database.
| Test file | Test name | Asserts |
|---|---|---|
| `CatalogMapperTests.cs` | `OrdersIslandsLevelsAndLessonsBySort` | output order follows `Sort`, not insertion order |
| | `ExcludesLessonsWithoutAPublishedVersion` | a lesson with `CurrentPublishedVersion = null` is absent; the published one has `Version` equal to it |
| | `DropsLevelsWithNoPublishedLessons` | such a level is absent |
| | `ComingSoonIslandHasNoLevels` | status `"coming_soon"` and empty `Levels` |
| | `MapsTitlesFromJson` | `Title.En` / `Title.Vi` equal the JSON values |
| | `RejectsInvalidTitleJson` | `TitleJson = "not json"` throws `InvalidOperationException` |
| | `AlwaysSchemaVersionOne` | `SchemaVersion == 1` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Authentication (the endpoint is public), ETags, pagination, lesson pack URLs (arrive with the CMS/R2 in M4), the kids app calling this endpoint (M3-07/M3-08 and a later card).

## Report (filled in by the sub-agent)
- **Summary:** `GET /catalog` (anonymous, `Cache-Control: public, max-age=300`) returns islands → levels → published lessons via a pure `CatalogMapper.ToResponse`; the endpoint is wired in `Program.cs` after `MapHealthEndpoints`.
- **Files changed:** `api/src/DreamyLearn.Api/Features/Catalog/CatalogResponse.cs`, `CatalogMapper.cs`, `CatalogEndpoints.cs`; `api/src/DreamyLearn.Api/Program.cs`; `api/tests/DreamyLearn.Api.Tests/Catalog/CatalogMapperTests.cs` (7 tests, not run).
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx` 0 Warning(s), 0 Error(s); `dotnet format api/DreamyLearn.slnx --verify-no-changes` exit 0; `pnpm lint` exit 0 (1 pre-existing warning in a frontend file, no errors); `pnpm format:check` exit 0.
- **Deviations from the card:** `Program.cs` also needed `using DreamyLearn.Api.Features.Catalog;`. The private static JSON options field is named `_jsonOptions` to satisfy IDE1006.
- **Notes for the next agent:** `Cache-Control` is set in the handler, not via an endpoint filter. Endpoint-level tests belong to M3-09.
