---
category: delivery
title: "M14-05 API: coloring pictures and crayons"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-05
milestone: M14
feature: M14-FA
type: build
wave: 3
depends_on: [M14-02, M14-04]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/data-model.md]
---

# M14-05 API: coloring pictures and crayons

## Goal
The Studio can manage pictures and crayons, and publish them as the file of M14-02. Use the `api-feature` skill.

## Files
`Features/ArtCorner/`: `ArtCornerEndpoints.cs`, `ArtCornerContracts.cs`, `ArtCornerRules.cs` (pure), `ArtCornerPublisher.cs`; entities `ColoringPage`, `ArtKit`; migration `AddArtCorner`; `Features/Import/ArtCornerImporter.cs`.

## Endpoints, all `StaffAdmin`
| Method and address | Does |
|---|---|
| `GET /staff/art-corner` | pictures (also hidden), boxes, sizes, `publishedAt`, `hasUnpublishedChanges` |
| `POST /staff/art-corner/pictures` | `{ mediaId, name, theme }`, starts hidden, last in order |
| `PATCH /staff/art-corner/pictures/{id}` | name, theme, shown, `mediaId` |
| `PUT /staff/art-corner/pictures/order` | all ids in order |
| `DELETE /staff/art-corner/pictures/{id}` | removes the row; the media file stays |
| `PUT /staff/art-corner/kit` | all boxes and sizes at once |
| `POST /staff/art-corner/publish` | writes the files |

Upload uses the existing `POST /staff/media`.

## Rules
- Same limits as the format in M14-02. Error codes: `missing_name`, `no_visible_box`, `too_many_boxes`, `too_many_colors`, `invalid_color`, `invalid_sizes`, `too_many_pictures`, `picture_too_large`, `order_mismatch`, `media_not_found`.
- A shown picture needs both names. Media must be a PNG or WebP image of at most 100 KB.
- **Publish:** copy new pictures to `packs/art-corner/{mediaId}.{ext}` first, then write `packs/art-corner/art-corner.json`. If a copy fails, the old file stays valid. Old pictures are not deleted: devices may still need them.
- `import-catalog` also imports `content/art-corner/` when the tables are empty; it never overwrites changes made in the Studio.

## Tests to write
| Test file | Asserts |
|---|---|
| `ArtCorner/ArtCornerRulesTests.cs` | every error code |
| `Integration/ArtCornerTests.cs` | add, change, order, hide, publish; hidden ones are not in the file; failed copy keeps the old file; author, reviewer and parent → 403 |
| `Import/ArtCornerImporterTests.cs` | first import; second import changes nothing |
| `packages/lesson-schema` contract test | the published example passes `validateArtCorner` |

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
Done 2026-12-25.
- More codes than planned: `name_too_long`, `invalid_theme`, `invalid_box_id`, `unsupported_picture` (not PNG or WebP), and `version_conflict` (409) when two people save at the same moment.
- `GET` also returns `published`, the file as children have it.
- Hidden boxes may be empty or without a name; `publish` and `kit` need one visible box with a color.
- The file written by the API and the schema of the apps are checked against the same example, `packages/lesson-schema/src/published-art-corner.example.json`.
- `import-catalog` publishes the first Art corner at once, so children have the same pictures as before.
