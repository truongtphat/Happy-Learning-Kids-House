---
category: delivery
title: "M16-02 API: new levels, full content checks"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-02
milestone: M16
feature: M16-FA
type: build
wave: 6
depends_on: [M16-14]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/data-model.md, packages/lesson-schema/]
---

# M16-02 API: new levels, full content checks

## Goal
Levels can be created through the API, and the server finds every problem the Studio finds.

## Files
| File | Change |
|---|---|
| `Features/Lessons/LessonDraftService.cs` | exists since [M20-02](../m20/m20-02-create-lesson-api.md) with create, start a version and save; "send to review" joins it |
| `Features/Lessons/LessonContentRules.cs` | the rules of `lessonPackSchema`, for all nine formats ([M21](../../m21-plan.md)) |
| `Features/Lessons/LessonTransitions.cs` | made with AI → only an admin publishes |
| `Features/Lessons/LevelService.cs`, `LevelEndpoints.cs` | create and order levels |
| `lesson-schema/src/testing/lessons/*.json` | good and bad examples, read by both languages; exist since M21-01 |
| migration `AddMadeWith` | `lesson_version.made_with` |

| Method and address | Who |
|---|---|
| `POST /staff/lessons` (from M20-02): plus `slug?`, `content?` | admin, author |
| `POST /staff/levels` `{ islandId, title, contentLanguage? }`, `PUT /staff/islands/{id}/levels/order` | admin |

## Rules
- Each problem has a stable code, a path (`activities.2.choices`) and a short English text.
- Drafts may be saved with problems; **sending to review needs none**. This is new for the Studio too: it already refuses in the browser, now the server does as well.
- Beyond the format: links, `<`, email addresses and phone numbers are refused; both languages present; every picture exists; at least one curriculum goal that we know.
- **Publish what was seen:** the Studio sends the hash of the content it showed; the server compares it inside the publishing step, else 409 `changed_since`. This holds for every lesson, not only AI-made ones.
- `made_with` is inherited by later versions. Whether an admin is needed depends on the mark **or** the author's role.
- Strict JSON: double and unknown fields, depth over 16 and invisible or direction characters are refused; the checked form is saved.
- Slug: lowercase, digits, hyphens, unique in the **whole** app (key from M20-01), because progress finds lessons by it. Reserved names as in M13-03.
- New lessons go to the end of their level, new levels to the end of their island: the importer knows levels by their position.
- Every one of the 83 published lessons must pass; if one fails, the rule is wrong or the lesson is fixed with the user's approval.

## Tests to write
| Test file | Asserts |
|---|---|
| `Lessons/LessonContentRulesTests.cs`, `lesson-pack.test.ts` | the same examples give the same answer in both |
| `Lessons/LessonTransitionsTests.cs` | AI-made: reviewer refused, admin allowed |
| `Integration/LessonCreateTests.cs` (add) | own slug, content; levels: roles, position |
| `content` test | all seed lessons pass the server's rules |

**Attack tests of this card:** D2, D3, D5, D6, D7, D8, D9, D10 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
**Built (2026-12-25).** All 83 published lessons pass, without problems and without notes. 10,000 random broken lessons do not crash the check.

| Different from the card, or worth knowing | Why |
|---|---|
| `<` is refused only at the start of a tag | Children answer with `<` and `>` in the comparison lessons |
| Only levels without lessons change places (`level_has_lessons`) | Published lessons carry the number of their level |
| The rules are several files in `Features/Lessons/Checks/` | One file would mix format, characters, links and sums |
| Also publishing runs the check | Lessons may stand in review from before this rule |
| An admin is needed as soon as **any** earlier version was made with an AI tool or by a contributor | Then a copy cannot lose it |
| The Studio changed too: it sends the hash, lists problems and unclear places | Publishing would not work without the hash |
| Sums are worked out in questions like "3 + 4 = ?" and in filled blanks | Attack D10 |

**Limit:** a phone number split over several answers is not found; the reviewer sees all texts (M16-08).
