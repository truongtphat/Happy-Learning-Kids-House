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
