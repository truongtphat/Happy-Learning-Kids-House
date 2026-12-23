---
category: delivery
title: "M10-06 API: pictures have names and can be read"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-06
milestone: M10
feature: M10-FA
type: build
wave: 2
depends_on: [M10-01]
model: main
owns: [api/src/DreamyLearn.Api/Features/Media/, api/src/DreamyLearn.Api/Features/Import/, api/src/DreamyLearn.Api/Data/, packages/api-client/]
---

# M10-06 API: pictures have names and can be read

## Goal
The Studio can show stored pictures. **Today the API can store a file but not send it back**, it keeps no name, and the lesson pictures are not in the library at all, so the new picture grid would be empty.

## Changes
| Part | Change |
|---|---|
| `media_asset.name` | New optional column, ≤ 80 characters. Migration with `dotnet ef migrations add AddMediaName` |
| `POST /staff/media` | Accepts `name`; control characters are rejected |
| `GET /staff/media` | Also returns `name` and `locale` (the language column has been missing since M4) |
| `GET /staff/media/{id}/content` | Sends the file to signed-in staff. Content type from our own kind and extension list, `nosniff`, `Content-Disposition: inline`, private cache. 404 when the row or the file is missing |
| `import-catalog` | Also registers the 39 pictures of `content/art/` under their names, once. The lessons already use these file names, so publishing a lesson stops failing with `missing_media` |
| `import-catalog`, island names | Stores the real island names in both languages instead of the ids, also for islands imported earlier (found in M10-03) |
| `packages/api-client` | `pnpm api:generate` |

## Rules
- The file is found by id, never by a path from the request. Reading uses the storage class that already blocks paths outside its folder.
- Range requests are not needed: files are at most 3 MB.

## Tests to write
| Test | Asserts |
|---|---|
| media endpoint tests | content and type match the upload; 401 without sign-in, 403 for parents, 404 for an unknown id and a missing file |
| import test | pictures are added once; a second run adds nothing; a seed lesson passes `pack-check` |
| validation test | name too long, control characters |

## Static checks
- `dotnet build api/DreamyLearn.slnx`, `dotnet format --verify-no-changes`, `pnpm typecheck` → exit 0

## Report

Done 2026-12-23. Migration `AddMediaName` (one optional column). 52 media, import and pack tests, build and format pass.
- Importing again also replaces a picture that was changed in `content/art/`; it never adds a second row.
- Island names now match the kids app ("Language", "Ngôn ngữ").
- **Found:** the editor saves an uploaded picture's full storage path, but a pack only accepts the bare file name, so such a lesson could not be published. Fixed in M10-04.
