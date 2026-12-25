---
category: delivery
title: "M15-05 API: where scenes are used, catalog and import"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-05
milestone: M15
feature: M15-FA
type: build
wave: 3
depends_on: [M15-02]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/data-model.md]
---

# M15-05 API: where scenes are used, catalog and import

## Goal
An island or a lesson points to a scene, and children get it with the next catalog.

## Files
| File | Change |
|---|---|
| `Data/Entities/Content.cs`, migration `AddSceneUse` | `SceneId?` on `Island` and `Lesson` |
| `Features/Scenes/SceneUseEndpoints.cs` | choose and clear |
| `Features/Catalog/CatalogResponse.cs`, `CatalogMapper.cs` | optional `scene { sceneId, version }`, left out when empty |
| `Features/Import/CatalogFile.cs`, `SceneImporter.cs`, `ImportCommand.cs` | scenes from `content/scenes/` |

| Method and address, `StaffAdmin` | Does |
|---|---|
| `GET /staff/islands` | islands with their scene |
| `PUT /staff/islands/{id}/scene`, `PUT /staff/lessons/{id}/scene` | `{ sceneId }` or `{ sceneId: null }` |

## Rules
- Only a published, not archived scene can be chosen (`scene_not_published`).
- The catalog is written again after choosing, clearing and publishing. The response says so only when it worked.
- `CatalogMapper` always gives the scene's current published version. A lesson without its own scene has no `scene`; the app falls back to the island.
- **Import:** a scene is brought in when its slug does not exist yet, with its pictures and as published. Existing scenes and choices are never changed. This ends the gap of M13, where publishing a lesson in the Studio wrote a catalog without scenes.
- Archived scenes stay readable for devices that still use them.

## Tests to write
| Test file | Asserts |
|---|---|
| `Integration/SceneUseTests.cs` | choose, clear, unpublished refused, in use cannot be archived, roles |
| `Catalog/CatalogMapperTests.cs` | with and without scene; the JSON passes `validateCatalog` |
| `Import/SceneImporterTests.cs` | first and second import; a change made in the Studio survives |

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
Done 2026-12-25. 677 API tests and 306 schema tests pass.
- `usedBy` (`kind`, `id`, `name`) is in the list and in a single scene. M15-10 finds the scene of a lesson there; the lesson endpoints are unchanged. Islands come with `sceneId`.
- Choosing answers `{ sceneId }`. A request without the field is refused, so a mistake never clears a choice.
- Archived, unpublished and unknown scenes all answer 400 `scene_not_published`; `scene_in_use` is 409.
- Two people at once: a scene is never archived while it is being chosen, and the catalog holds both changes (also for lessons, where the later file could miss the earlier change before).
- Imported pictures are renamed (`scene-forest-background.webp`), because every scene has a `background.webp` and the media library is one folder.
- Beside the card: `CatalogReader.cs`, because `/catalog` and the published file had the same query twice; the shared example `packages/lesson-schema/src/testing/catalogs/from-the-api.json`, which the API must write and `validateCatalog` must accept.
- An existing database needs the migration `AddSceneUse`; run the import again to bring in the two scenes.
