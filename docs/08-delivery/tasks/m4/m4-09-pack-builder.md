---
category: delivery
title: "M4-09 Pack builder and publish (API)"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/lesson-pack-format.md
  - 03-content/audio-and-voices.md
  - 08-delivery/tasks/m4/m4-02-lesson-versions.md
  - 08-delivery/tasks/m4/m4-08-tts-generation.md
id: M4-09
milestone: M4
feature: M4-FF
type: build
wave: 9
depends_on: [M4-02, M4-04, M4-08]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Packs/, api/src/DreamyLearn.Api/Features/Lessons/LessonEndpoints.cs, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Packs/, api/openapi/, packages/api-client/src/schema.d.ts]
---

# M4-09 Pack builder and publish (API)

## Goal
When a version is published, build its immutable pack (`lesson.json`, `manifest.json`, referenced images and audio) under `packs/{slug}/v{n}/` through `IMediaStorage`, record `PackUrl` and `PackHash`, and rebuild `packs/catalog.json`. Format: [lesson pack format](../../../03-content/lesson-pack-format.md). Use the `api-feature` skill.

## Design decisions (do not change)
- `PackBuilder.BuildAsync(LessonVersion, Lesson)`:
  1. Parse `ContentJson`; set `lessonId` to the lesson slug (the catalog and sync identify lessons by slug).
  2. Collect file names referenced by `image` fields. Each must exist as a `MediaAsset` (`Kind=Image`, `R2Key` ending with the name) else 409 `missing_media` listing names.
  3. Audio: for each TTS asset of this version (key pattern from M4-08 `media/audio/tts/{versionId}/{activityId}.{slot}.{locale}.{voiceId}.{hash}.opus`) fill `promptAudio` / `targetAudio` as `{ locale: { voiceId: fileName } }`, file name flat (`{activityId}-{slot}-{locale}-{voiceId8}.opus`). Human audio already referenced in content stays as is and must exist.
  4. Copy files with `IMediaStorage` to `packs/{slug}/v{n}/{file}`; write `lesson.json` and `manifest.json` (`files` with `bytes`, `kind`, `lang`, `voiceId` for audio). Total size > 800 KB for one language and voice → 409 `pack_too_large`.
  5. `PackHash` = SHA-256 hex of `manifest.json`; `PackUrl` = `packs/{slug}/v{n}/manifest.json`.
- Immutable: if `packs/{slug}/v{n}/` already has a manifest recorded (`PackUrl` set), building again returns 409 `pack_exists`; never overwrite.
- Catalog: `CatalogPublisher` rebuilds `packs/catalog.json` from islands, levels and each lesson's `CurrentPublishedVersion` in the same shape as `lesson-schema/src/catalog.ts`; written after a successful build.
- Hook: the `in_review→published` transition in `LessonEndpoints.cs` runs the builder **before** committing the status change; a builder failure leaves the version `in_review` and returns its error (single transaction around the status change). Also `archived`: if the archived version equals `CurrentPublishedVersion`, set it to the previous published version or null, then rebuild the catalog (settles the open M4-02 note).
- `GET /staff/lessons/{lessonId}/versions/{version}/pack-check` (`StaffOnly`): dry run returning `{ ok, missingMedia[], totalBytes }`, no writes.
- Storage keys come only from the slug, the version number and sanitized flat names (`^[a-z0-9][a-z0-9._-]*$`); anything else → 400 `invalid_file_name`.

## Files
| File | Purpose |
|---|---|
| `Features/Packs/PackBuilder.cs`, `PackManifestWriter.cs` (pure), `CatalogPublisher.cs`, `PackErrors.cs`, `PackEndpoints.cs` | feature |
| `Features/Lessons/LessonEndpoints.cs` | call builder in the publish and archive transitions |
| `Program.cs` | register services, `app.MapPackEndpoints();` |
| `api/tests/DreamyLearn.Api.Tests/Packs/*.cs` | tests (local storage in a temp dir) |

## Steps
1. Pure manifest writer and file-name sanitizer first, then builder, catalog publisher, endpoint, then the transition hook. No migration (`PackUrl`, `PackHash` exist). `pnpm api:generate`.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `PackManifestWriterTests` | manifest lists lesson, images, audio with lang and voiceId; hash stable |
| `PackBuilderTests` (integration, fake storage) | builds files at the right keys; missing image → `missing_media`; oversize → `pack_too_large`; second build → `pack_exists` |
| `PublishFlowTests` | publish builds pack and sets `PackUrl`, `PackHash`, `CurrentPublishedVersion`; failure keeps `in_review`; catalog lists the lesson; archiving the current version rolls back `CurrentPublishedVersion` |
| `PackCheckEndpointTests` | dry run reports missing media, writes nothing; anonymous 401 |

## Static checks
- `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
R2 storage implementation (local storage only; R2 arrives with deploy), image re-encoding, CDN cache purge, admin publish progress UI.

## Report (filled in by the sub-agent)
- **Summary:** Built the pack builder and publish path. Publishing a version in review now builds `packs/{slug}/v{n}/` (lesson.json, manifest.json, referenced images and audio), records `PackUrl`/`PackHash`, and rebuilds `packs/catalog.json`, all in one transaction. Archiving the current version rolls `CurrentPublishedVersion` back to the previous published one and rebuilds the catalog. `GET /staff/lessons/{lessonId}/versions/{version}/pack-check` is a dry run. Pure pieces: `PackPlanner`, `PackManifestWriter`, `PackFileNames`.
- **Files:** `api/src/DreamyLearn.Api/Features/Packs/` (PackBuilder, PackPlanner, PackManifestWriter, PackFileNames, PackErrors, PackEndpoints, CatalogPublisher, LessonPublicationService, PackSourceReader), `Features/Lessons/LessonEndpoints.cs` (publish and archive transitions), `Program.cs` (services, `MapPackEndpoints`), `api/tests/DreamyLearn.Api.Tests/Packs/` (PackManifestWriterTests, PackBuilderTests, PublishFlowTests, PackCheckEndpointTests, plus helpers PackTestFakes, PackTestData, TempMediaRoot), `api/openapi/DreamyLearn.Api.json`, `packages/api-client/src/schema.d.ts` (regenerated via `pnpm api:generate`).
- **Static checks:**
  - `dotnet build api/DreamyLearn.slnx`: 0 errors, 0 warnings.
  - `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0.
  - `pnpm lint`: 0 errors; 1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx` (not in `owns`, left alone).
  - `pnpm format:check`: pass.
  - `python .claude/skills/project-docs/scripts/check_docs.py`: OK, 119 docs valid.
  - Tests were not run, per the card.
- **Deviations:**
  - `IMediaStorage` has no read method, and the builder must copy stored files. I added a Packs-local `IPackSourceReader` with `LocalPackSourceReader` (registered in `Program.cs`) instead of editing `Features/Media` (outside `owns`). The right fix is an `OpenReadAsync` on `IMediaStorage`, which R2 will also need.
  - Images and human audio are matched by `R2Key` ending with the file name, as the card says. But M4-04 stores only `media/{kind}/{guid}.{ext}` and drops the original name, so a named reference such as `letter-a.webp` never matches and reports `missing_media`. This needs a decision: keep the original name in the upload, or match on a different key.
  - The name pattern uses `\z` instead of `$`, so a trailing newline is rejected.
  - Pack-check `totalBytes` is the sum of all files. The 800 KB limit is applied to the largest single language and voice variant (lesson + images + that audio), and that drives `ok`.
  - The media query loads all image and audio rows in memory. Fine at MVP scale; needs a filter later.
  - Tests use `WithWebHostBuilder` to point `Media:LocalRoot` at a temp dir. The existing `LessonFlowTests` publish still writes under `./media-data`.
- **Notes:**
  - Pack files are written before the DB commit. If the commit fails, orphan files remain; the next publish overwrites them, since the storage `SaveAsync` overwrites and the `PackUrl` guard only covers recorded packs.
  - TTS audio is taken from `TtsPlanner` keys that exist in storage (current text only). A missing file leaves the text fallback.
  - The `archived` transition now runs through `LessonPublicationService.ArchiveAsync`, which settles the open M4-02 note on `CurrentPublishedVersion`.
