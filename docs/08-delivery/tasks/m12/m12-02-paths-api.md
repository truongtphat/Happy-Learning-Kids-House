---
category: delivery
title: "M12-02 API: learning paths"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/data-model.md
  - 05-policies/security.md
id: M12-02
milestone: M12
feature: M12-FA
type: build
wave: 3
depends_on: [M12-01]
model: main
owns: [api/src/DreamyLearn.Api/Features/Paths/, api/src/DreamyLearn.Api/Features/Sync/, api/src/DreamyLearn.Api/Features/Summary/, api/src/DreamyLearn.Api/Features/Account/, api/src/DreamyLearn.Api/Data/, api/src/DreamyLearn.Api/Program.cs, packages/api-client/, apps/kids/src/shared/api/error-codes.ts]
---

# M12-02 API: learning paths

## Goal
A parent keeps paths and gives one to a child; the child's devices receive it with sync.

## Tables (migration `AddLearningPaths`)
| Table | Columns | Keys |
|---|---|---|
| `learning_path` | id, parent_id, title (40), created_at, updated_at | parent cascade |
| `learning_path_item` | path_id, position, lesson_id | key (path_id, position), unique (path_id, lesson_id), path cascade |
| `learning_path_child` | child_id, path_id, given_at | **key child_id: one path per child**; both cascade |

## Endpoints (`Features/Paths/`, parent only)
| Call | Does | Errors |
|---|---|---|
| `GET /paths` | `[{ id, title, lessonIds, childIds, updatedAt }]`, newest first | – |
| `POST /paths` `{ title, lessonIds }` | 201 | 400 `invalid_path_title`, `invalid_path_lessons`; 409 `path_limit` |
| `PUT /paths/{id}` `{ title, lessonIds }` | replaces title and order; 200 | same 400s; 404 |
| `DELETE /paths/{id}` | 204; progress is untouched | 404 |
| `PUT /children/{id}/path` `{ pathId or null }` | gives, replaces or takes away; 204 | 404 for a child or path of someone else |

## Rules
- Title: trimmed, 1–40 characters, no control characters, no `<`, no link (`://` or `www.`). Lessons: 1–30, no duplicates, each published on a live island. At most 20 paths per parent.
- Slugs are resolved exactly as sync does: move `LoadLessonIdsBySlugAsync` to `Features/Lessons/LessonSlugs.cs` and use it in both, or progress and path could mean different lessons.
- `SyncResponse.Path` is `{ id, title, lessonIds } | null`, always complete. Lessons no longer published are left out; an empty path is `null`.
- `SummaryResponse.Path` is `{ title, lessonsCompleted, lessonsTotal } | null`, with the same filter.
- The account download includes the paths, their lessons and which child has them.
- Titles are never logged.

## Tests to write
| Test file | Asserts |
|---|---|
| `Paths/PathRequestValidatorTests.cs` | title rules (Vietnamese accents allowed), 0, 1, 30 and 31 lessons, duplicates |
| `Integration/PathTests.cs` | create, edit order, delete; 21st path → 409; unknown and unpublished lesson → 400; giving a second path replaces the first; one path for two children; deleting a path keeps the stars |
| `Integration/PathTests.cs` (rights) | another parent gets 404 on every call and cannot give their path to this child or this path to theirs; a staff token is refused; a linked device cannot call `/paths` |
| `Integration/SyncTests.cs`, `AccessTests.cs` | path on `/sync` and `/device/sync`; archived lesson left out; `null` after taking it away |
| `Integration/AccountTests.cs` | in the download; gone after account deletion |

## Docs in this card
`data-model.md`; the table in `privacy-notice.md` (path name, lessons, child); `child-access-spec.md`: a linked device also receives its child's path.

## Static checks
As M12-01.

## Out of scope
Several paths per child, second guardians, teachers, sharing.

## Report

Done 2026-12-23. 13 new integration tests and 15 validator cases; build without warnings.

- `GET /paths` keeps lessons that are no longer published, so the editor can take them out with a note. The child's devices and the progress count leave them out.
- Saving a path locks it first, so two saves at the same moment cannot mix their lessons.
- The path texts of `error-codes.ts` come with the screens that use them (M12-06); no text exists yet.
