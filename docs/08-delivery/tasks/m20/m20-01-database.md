---
category: delivery
title: "M20-01 Database: indexes, unique names, cleanup"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-01
milestone: M20
feature: M20-FA
type: build
wave: 2
depends_on: [M20-00]
model: main
owns: [api/, docs/04-architecture/]
---

# M20-01 Database: indexes, unique names, cleanup

## Goal
Close [findings 1 to 6](../../../04-architecture/database-design.md#findings-2026-12-24), and make sure slow queries are noticed.

## Files
| File | Change |
|---|---|
| `Data/DreamyLearnDbContext.cs`, migration `AddDatabaseGuards` | the keys below |
| `Features/Lessons/LessonSlugs.cs` | one lesson per name; the choice of the lowest id goes |
| `Features/Auth/ExpiredSessionCleanup.cs` | `BackgroundService`, once a day |
| `Features/Summary/LearningGoals.cs` | the goals of published lessons, kept in memory |
| `Features/Import/CatalogImporter.cs` | finds a lesson by name in the whole app |
| `Integration/QueryPlanTests.cs`, `QueryCountTests.cs` | the checks below |

| Table | Key | Query it serves |
|---|---|---|
| `refresh_token` | `family_id` | end a session |
| `refresh_token` | `parent_id` | account download and deletion |
| `lesson` | unique `slug`; `level_id` instead of `level_id, slug` | sync, paths |
| `curriculum_tag` | unique `framework, code` | publishing |

## Rules
- Before a unique key is added, the migration merges double learning goals and moves their links. Double lesson names stop it with a message that lists them: they belong to children's progress and are never merged automatically.
- Cleanup deletes sessions that expired more than one day ago, 5,000 at a time. Used but not yet expired ones stay: they show that a session was copied.
- Goals in memory are dropped when a lesson is published or archived, and after 5 minutes in any case.
- A name in the import that belongs to a lesson in another level stops the import. It never moves a lesson.

## Tests to write
| Test file | Asserts |
|---|---|
| `QueryPlanTests` | with 100,000 sessions and events and 5,000 lessons: `EXPLAIN` of the sync, session, account and path queries shows no `Seq Scan` on a table that grows |
| `QueryCountTests` | one sync with events, play time, path and rewards needs at most 20 queries; the same number for 1 and for 200 events |
| `ExpiredSessionCleanupTests` | expired → gone; used but valid → stays, and using it again still ends the session |
| `MigrationTests` | double goals are merged and links kept; double names stop with the names |
| `SummaryTests` (add) | a newly published lesson counts at once |

## Checks
`dotnet build api/DreamyLearn.slnx` without warnings · `dotnet format api/DreamyLearn.slnx --verify-no-changes` · `dotnet test --solution api/DreamyLearn.slnx`. No difference in `packages/api-client`. Measure again as in the findings and add the numbers there.

## Report

Done 2026-12-24. All 491 API tests pass; no change in `packages/api-client`.
- Keys as planned in the migration `AddDatabaseGuards`. Double goals are merged, double lesson names stop it with a list.
- Measured with 100,000 sessions and 5,000 lessons on PostgreSQL 18: ending a session 63 → 0.12 ms, account download and deletion 75 → 0.09 ms, lesson names 0.36 → 0.06 ms ([findings](../../../04-architecture/database-design.md#findings-2026-12-24)).
- `QueryPlanTests` runs the real requests, takes the queries the API sent and asks PostgreSQL for their plan. Proven: without the `family_id` index it fails.
- Added: two lessons with the same new goal published at the same moment would now hit the unique key, so the goal is inserted with "do nothing if it exists".
- The first cleanup runs 5 minutes after the start, then daily. After an import the parent page can show the old goals for up to 5 minutes.
