---
category: architecture
title: "Database design rules and performance"
status: decided
updated: 2026-12-25
related:
  - 04-architecture/data-model.md
  - 04-architecture/overview.md
  - 04-architecture/hosting.md
  - 08-delivery/languages-plan.md
---

# Database design rules and performance

**Rule from the user (2026-12-24): the database must be well designed, scalable, flexible and easy to extend, and above all fast.** The rules below are how we apply it. The tables are in the [data model](data-model.md). [Findings](#findings-2026-12-24) are measured, not yet fixed.

## Fast
1. **The fastest query is none.** Children read published files from the CDN and play from the device. The database serves sign-in, sync, the parent area and the Studio, never a lesson.
2. **Every query that runs for families uses an index.** Reading a whole table is allowed only for small lists of our own (islands, levels, rewards).
3. **An index needs a query, a query needs an index.** Each index makes writing slower and takes space, so none is added "just in case". Foreign keys have one.
4. **Totals are kept, not recounted:** `lesson_progress`, `lesson_practice`. A page never adds up `progress_event`.
5. Read only the columns needed, in a fixed number of queries. No query inside a loop. Lists have a limit; long ones continue after the last key, not with `OFFSET`.
6. **API and database stand next to each other.** One sync makes about 15 short queries; 20 ms of distance for each would add 0.3 s.

**Targets**, at the reference size (10,000 children, 1 million events, 500,000 sessions, 5,000 lessons):

| What | Limit |
|---|---|
| One query for a child or parent | 5 ms in the database |
| All queries of one sync | 30 ms |
| Parent page, Studio list | 50 ms |

## Well designed
7. **One fact, one place.** A copy is allowed only for speed, with the source named in the data model and one piece of code that keeps it right.
8. **The database guards the rules:** foreign keys, unique keys, `NOT NULL` and checks. An id column that may point to several tables is not allowed, because nothing can check it.
9. Changes that belong together are one transaction. Repeating a sync never counts twice.
10. What grows forever has an end: each such table names in the data model when its rows are deleted.

## Easy to extend
11. **More of the same is a row, not a column.** `voice_en_id` and `voice_vi_id` show why: a third language would need a new column.
12. **`jsonb` only for what is always read and written as a whole**, such as the content of a lesson version. What we search, join or count gets a column.
13. Migrations are made with `dotnet ef`, and the running app keeps working during one: add first, fill, switch the code, remove in a later release.

## Techniques in use
What the tables really do today, and why.

| Technique | Where | Why | Price, or what was not chosen |
|---|---|---|---|
| **Relational core, `jsonb` for lessons** | `lesson_version.content_json` | A lesson is read and written as a whole and its form changes often; everything we search has columns | The database cannot check inside. Not chosen: a table per activity type |
| **Ids as UUID** | All main tables | The device can make an id offline; ids tell nothing about counts | 16 bytes, not in order. Not chosen: numbers |
| **Natural double keys** | `lesson_progress (child_id, lesson_id)`, `child_play_day`, `child_reward` | The key itself forbids doubles and serves the main query | |
| **Key as a rule** | `learning_path_child` has the child alone as key | "One path per child" cannot be broken by code | |
| **Events plus a kept total** | `progress_event` → `lesson_progress` | The history explains, the total is fast | Two places, one piece of code (`ProgressMerge`) in one save. `lesson_practice` works the same (`LessonPracticeStore`): only new events are added, by the database itself, in the same transaction |
| **Versions instead of changes** | `lesson_version` | A child finishes the version that was started; easy to go back | More rows |
| **Row lock and advisory lock** | `SceneUseEndpoints.cs`, `CatalogPublisher.cs` | A scene is never archived while it is being chosen; two changes at once both reach the catalog file | A second change waits a moment. Only for rare Studio actions, never for families |
| **Optimistic locking with `xmin`** | `lesson_version`, `coloring_page`, `scene` | Two people edit one draft: the second is told. PostgreSQL has the counter already | The second person must load again. Not chosen: locks |
| **One-step claim** (`UPDATE … WHERE used_at IS NULL`) | `RefreshRotation` | Of several requests at once exactly one wins | |
| **Unique key, then try again** | Sync, new versions | Safe with two devices; asking first is not | One more round in rare cases |
| **Cascade for family, restrict for content** | Foreign keys | Deleting an account leaves nothing; a lesson with results cannot vanish | |
| **Only hashes of secrets** | Tokens, codes, PINs, passwords | A stolen copy of the database opens nothing | A lost one cannot be shown again |
| **Shared answers kept in memory** | `LearningGoals` | The same for every family, changes only when something is published | After an import up to 5 minutes old; counted per process |
| **Daily cleanup in small steps** | `ExpiredSessionCleanup` | The table stops growing; 5,000 rows at a time never lock it for long | One day later than possible |
| **Status as text** | `status`, `kind`, `role` | Readable, new values without a migration | A few bytes; no check in the database yet |
| **Texts per language as `jsonb`** | `title_json`, `name_json` | Always read together | Changes with M19 ([proposal](../01-product/more-languages-spec.md)) |
| **One table for two kinds of account** | `refresh_token.parent_id` + `account_kind` | One piece of code for all sessions | Breaks rule 8: no foreign key. Kept, because deleting an account removes its rows in the same transaction. Not to be repeated |

## Growing
Take the next step only when a target is missed and measuring shows why:
1. Better query or index → 2. more memory for PostgreSQL → 3. bigger server → 4. old events deleted or split by month → 5. a read copy for reports. No cache server, sharding or second database before that; each adds work and new ways to fail.

## How it is checked
| Check | When |
|---|---|
| Test: the family queries use an index, with 100,000 rows (`QueryPlanTests`) | Every push |
| Test: one sync needs at most 20 queries, the same for 1 and 200 events (`QueryCountTests`) | Every push |
| New table or query: rules above, in the `api-feature` skill | Every API change |
| Slowest queries on the server (`pg_stat_statements`) | After going live, at each milestone |

## Findings (2026-12-24)
Measured with the real migrations on PostgreSQL 18, on a developer computer, filled with made-up data at the reference size; best of 7 runs, data in memory. A small server will be slower, so compare the columns, not single numbers.

**Good:** key structure and content design hold. The other sync queries that were measured take 0.01 to 0.3 ms.

| # | Finding | Before | After |
|---|---|---|---|
| 1 | Ending a session searches all sessions (`refresh_token.family_id` has no index) | 63 ms | 0.12 ms |
| 2 | Data download and account deletion do the same (`parent_id`) | 75 ms | 0.09 ms |
| 3 | Used and expired sessions are never deleted, so 1 and 2 get slower for good | grows forever | deleted after they expire |
| 4 | Each sync looks up lessons by their short name without an index, and the name is unique only within a level | 0.36 ms with 5,000 lessons | 0.06 ms, and unique in the whole app |
| 5 | The parent page reads the learning goals of all lessons each time | 6.9 ms with 5,000 lessons; little with today's 83 | keep in memory until something is published |
| 6 | `curriculum_tag` may hold the same goal twice (no unique key on framework and code) | possible | unique key |
| 7 | One column per language for a child's voice | needs a migration per language | `child_language`, with M19 |
| 8 | `progress_event` keeps every answer forever: about 250 bytes each with indexes. 10,000 children with 20 events a day make about 18 GB a year | no end | [open question 10](../01-product/open-questions.md) |

**Fixed:** 1 to 6 on 2026-12-24 in [M20-01](../08-delivery/tasks/m20/m20-01-database.md), 7 in M19-01, 8 after the answer.
