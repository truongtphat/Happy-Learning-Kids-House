---
category: delivery
title: "M15-02 API: scenes, drafts and versions"
status: in-progress
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-02
milestone: M15
feature: M15-FA
type: build
wave: 2
depends_on: [M15-00]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/data-model.md]
---

# M15-02 API: scenes, drafts and versions

## Goal
The server keeps scenes, checks them and publishes them as the files of [M13-05](../m13/m13-05-scene-files.md). Use the `api-feature` skill.

## Files
`Features/Scenes/`: `SceneEndpoints.cs`, `SceneContracts.cs`, `SceneContentRules.cs` (pure), `ScenePublisher.cs`, `SceneSlugs.cs`; entities `Scene`, `SceneVersion`; migration `AddScenes`.

## Endpoints, all `StaffAdmin`
| Method and address | Does |
|---|---|
| `GET /staff/scenes` | list with state, places of use, background and head item |
| `POST /staff/scenes` | `{ name, copyOf? }`; without `copyOf` a blank scene. A template is a normal scene that is copied |
| `GET /staff/scenes/{id}` | draft, `draftUpdatedAt`, versions, places of use |
| `PUT /staff/scenes/{id}/draft` | `{ content, name, draftUpdatedAt }` |
| `POST /staff/scenes/{id}/publish` | `{ draftUpdatedAt }` → new version |
| `POST /staff/scenes/{id}/versions/{version}/restore` | copies that version into the draft |
| `POST /staff/scenes/{id}/archive`, `/unarchive` | only when unused |

## Rules
- **Saving a draft** accepts unfinished scenes (no background yet) but refuses unknown lists, sizes out of range, more than 6 friends, bad file names and content over 16 KB.
- **Publishing** needs a complete scene: the rules of `sceneSchema`, both names, every picture in the media library as WebP, together ≤ 200 KB.
- `draftUpdatedAt` differs → 409 `scene_changed`. Nothing is overwritten.
- `slug` from the English name, unique, never changes; `scenes`, `art-corner`, `catalog` and existing lesson slugs are refused by adding a number.
- Publish: pictures and `files.json`, then `scene.json`, then the version row, then the catalog. If a step fails, children keep the old version, and trying again is safe.
- Error codes: `scene_changed`, `scene_in_use`, `invalid_scene`, `missing_name`, `missing_picture`, `scene_too_large`, `too_many_scenes` (200).
- C# rules and `sceneSchema` must agree: both read the same test examples in `packages/lesson-schema/src/testing/scenes/*.json` (good and bad).

```csharp
public sealed record SceneDraftRequest(JsonElement Content, LocalizedTextResponse Name, DateTimeOffset DraftUpdatedAt);
public sealed record SceneListItem(Guid Id, string Slug, LocalizedTextResponse Name, string State, int? PublishedVersion, IReadOnlyList<SceneUse> UsedBy);
```

## Tests to write
| Test file | Asserts |
|---|---|
| `Scenes/SceneContentRulesTests.cs` | all shared examples, good and bad |
| `Integration/SceneTests.cs` | blank, copy, save, conflict, publish twice, restore, archive; author, reviewer, parent → 403 |
| `Integration/ScenePublishTests.cs` | files as in M13; missing and too large pictures; storage failure keeps the old version |

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
