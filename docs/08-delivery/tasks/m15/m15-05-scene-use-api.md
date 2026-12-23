---
category: delivery
title: "M15-05 API: where scenes are used, catalog and import"
status: todo
updated: 2026-12-23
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
