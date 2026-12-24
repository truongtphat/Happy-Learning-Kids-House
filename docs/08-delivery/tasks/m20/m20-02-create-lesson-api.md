---
category: delivery
title: "M20-02 API: create a lesson in a level"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-02
milestone: M20
feature: M20-FB
type: build
wave: 3
depends_on: [M20-01]
model: main
owns: [api/, packages/api-client/]
---

# M20-02 API: create a lesson in a level

## Goal
A lesson can be created through the API, and its language always fits its level.

## Files
| File | Change |
|---|---|
| `Features/Lessons/LessonDraftService.cs` | create, start a version, save; taken out of `LessonEndpoints.cs` first, without changing behavior (`safe-refactor` skill, own commit) |
| `Features/Lessons/LessonPlacement.cs` | pure: does the content fit the level? |
| `Features/Lessons/LessonSlugMaker.cs` | pure: name from the English title |
| `Features/Lessons/LevelEndpoints.cs` | the list of levels |

## Contract
| Method and address | Who |
|---|---|
| `POST /staff/lessons` | admin, author |
| `GET /staff/levels` | staff |

```csharp
public sealed record CreateLessonRequest(Guid LevelId, LocalizedTextInput Title);
public sealed record StaffLevelResponse(Guid Id, string IslandSlug, LocalizedTextResponse IslandName,
    LocalizedTextResponse Title, string? ContentLanguage);
// LessonListItemResponse and LessonDetailResponse: plus string? ContentLanguage, from the level.
```
Answer of `POST`: 201 with `LessonDetailResponse`; version 1 is a draft of the caller.

## Rules
- **The level decides.** The server writes `lessonId`, `island`, `level` and `contentLanguage` into the first draft. When a draft is saved, sent to review or published and one of the four differs from the level: 400 `lesson_place_mismatch`. The language is stored once, in `level`; the copy in the content exists for the player and is guarded here.
- Name: lowercase, digits, hyphens, at most 60 characters, from the English title; when taken, a number is added. It never changes. Reserved names as in `reserved-ids.ts`. Two people at the same moment: the unique key decides, and the second try gets the next number.
- Both titles are required, 1 to 80 characters, one line, no `<`.
- New lessons go to the end of their level. Not in the catalog until published.
- The lesson list reads at most 1,000 lessons in one query (200 today) and says so when there are more. No content in the list.

## Tests to write
| Test file | Asserts |
|---|---|
| `LessonSlugMakerTests`, `LessonPlacementTests` | names with accents and signs, taken, reserved; each of the four fields wrong |
| `Integration/LessonCreateTests` | author and admin yes; reviewer, parent, linked device and nobody → refused; unknown level → 404; two at once; not in the catalog before publishing; whole way to a published pack |
| `EndpointMatrixTests` (add) | both addresses |
| `Integration` import test (add) | a second import leaves a Studio lesson alone |

## Checks
`dotnet build api/DreamyLearn.slnx` without warnings · `dotnet format api/DreamyLearn.slnx --verify-no-changes` · `dotnet test --solution api/DreamyLearn.slnx`. `pnpm api:generate`, commit the client. All 83 lessons still save and publish.

## Report

Done 2026-12-24. Refactoring first, in its own commit (`LessonDraftService`), then the feature.
- All 83 lessons of the repository fit their level (`EveryLessonInTheRepositoryFitsItsLevel`).
- `GET /staff/lessons` now answers `{ lessons, hasMore }`, because "there are more" had no place in a plain list.
- A draft may still leave out `lessonId`, `island` or `level`; a value that is there must be right. The language must always be right ([rule](../../../03-content/bilingual-model.md#who-decides-the-language)).
- Five authors with the same title at the same moment get five names. After five tries in a row the answer is `version_conflict`.
