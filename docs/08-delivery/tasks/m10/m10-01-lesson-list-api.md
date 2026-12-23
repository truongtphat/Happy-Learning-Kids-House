---
category: delivery
title: "M10-01 API: names and author in the staff lesson list"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-01
milestone: M10
feature: M10-FA
type: build
wave: 1
depends_on: [M9-08]
model: main
owns: [api/src/DreamyLearn.Api/Features/Lessons/, packages/api-client/]
---

# M10-01 API: names and author in the staff lesson list

## Goal
The Studio can show where a lesson belongs and who may review it, without extra requests.

## Changes
| Part | Change |
|---|---|
| `LessonListItemResponse` | Add `islandSlug`, `islandName`, `levelTitle` (both `{ en, vi }`), `islandSort`, `levelSort`, `lessonSort` and `latestAuthorId` (nullable) |
| `ListLessons` | Read them in the same query. Order by island, level, lesson instead of by slug |
| `packages/api-client` | `pnpm api:generate` |

No migration. `latestAuthorId` is needed because an author may not review their own lesson: Home must not offer that.

## Tests to write
| Test | Asserts |
|---|---|
| lesson list integration test | names, order and author are returned; a lesson without versions has no author; parents still get 403 |

## Static checks
- `dotnet build api/DreamyLearn.slnx`, `dotnet format --verify-no-changes`, `pnpm typecheck` → exit 0

## Report

Done 2026-12-23. The list is ordered by island, level and lesson, and returns names and the latest author. New `LessonListTests` (order, names, author); the parent refusal was already covered by `LessonAuthorizationTests`. All 51 lesson tests, build and format pass. The Studio's list test got the new fields.
