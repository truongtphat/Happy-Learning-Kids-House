---
category: delivery
title: "M4-04 Media upload (API, storage abstraction)"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/lesson-pack-format.md
  - 05-policies/security.md
  - 04-architecture/hosting.md
id: M4-04
milestone: M4
feature: M4-FB
type: build
wave: 2
depends_on: [M4-01]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Media/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Media/, api/openapi/, packages/api-client/src/schema.d.ts]
---

# M4-04 Media upload (API, storage abstraction)

## Goal
Authors upload images and human audio. The R2 account (M3-10) is not required yet: write against an `IMediaStorage` interface with a local-disk implementation for development and tests; the R2 (S3-compatible) implementation is added in M4-09 or at deploy. Use the `api-feature` skill.

## Design decisions (do not change)
- `POST /staff/media` (`StaffAuthor`), `multipart/form-data`: fields `file`, `kind` (`image|audio`), optional `locale` (`en|vi`), optional `voiceId`. Response: `{ id, kind, bytes, durationMs?, r2Key }`.
- `GET /staff/media?kind=&locale=` (`StaffOnly`): newest first, max 200.
- Validation is by **content, never by file name or the client's content type**: check magic bytes (pure `MediaSniffer.Detect(ReadOnlySpan<byte>)`): PNG, JPEG, WebP for images; Ogg (Opus/Vorbis), MP3, MP4/M4A (`ftyp`) for audio. Anything else → 400 `unsupported_media`.
- Size limits: image ≤ 2 MB, audio ≤ 3 MB (`file_too_large`, 413 or 400). Set the request body limit on the endpoint.
- The stored key is generated: `media/{kind}/{guid}.{ext}` with the extension from the sniffed type. The original file name is never used or stored.
- Re-encoding (images to WebP, audio to Opus) is **not** done here: it happens in the pack builder (M4-09). Note this in the code comment only if useful.
- `IMediaStorage`: `Task SaveAsync(string key, Stream content, string contentType, CancellationToken)`, `Task DeleteAsync(string key, CancellationToken)`. `LocalMediaStorage` writes under the configuration path `Media:LocalRoot` (default `./media-data`, add to `.gitignore`); it must reject keys that are rooted or contain `..`.
- No public serving endpoint: media is served from R2 later.

## Files
| File | Purpose |
|---|---|
| `Features/Media/MediaEndpoints.cs` | `MapMediaEndpoints()` |
| `Features/Media/MediaSniffer.cs` | pure magic-byte detection |
| `Features/Media/IMediaStorage.cs`, `LocalMediaStorage.cs` | storage |
| `Features/Media/MediaRequests.cs` | validation for kind/locale/size |
| `Program.cs` | register `IMediaStorage` + one line `app.MapMediaEndpoints();` |
| `.gitignore` | add `media-data/` |
| `api/tests/DreamyLearn.Api.Tests/Media/*.cs` | tests |

## Steps
1. `MediaSniffer` and request validation first (pure).
2. Storage + endpoints; the endpoint streams to storage, never reads a whole file into a string.
3. Wire in `Program.cs` (merge one line + one service registration).
4. `pnpm api:generate`.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `MediaSnifferTests` | each accepted format detected from header bytes; a `.png` name with HTML content refused; empty and truncated input refused |
| `LocalMediaStorageTests` | saves and deletes; rejects `../x`, rooted and empty keys |
| Integration `MediaUploadTests` | valid PNG upload creates a `media_asset` row and a file; oversized and wrong-type uploads refused; list filter by kind |
| Integration `MediaAuthorizationTests` | reviewer gets 403 on upload; anonymous 401; parent token refused |

## Static checks
- `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
R2 implementation, re-encoding, thumbnails, deleting media in use, admin screens, audio duration extraction (leave `durationMs` null).

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
