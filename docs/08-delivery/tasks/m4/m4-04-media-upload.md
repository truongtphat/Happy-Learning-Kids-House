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
- **Summary:** Built `POST /staff/media` (StaffAuthor, multipart) and `GET /staff/media` (StaffOnly). Validation is by magic bytes (`MediaSniffer.Detect`), size caps 2 MB image / 3 MB audio, generated keys `media/{kind}/{id}.{ext}`, and `IMediaStorage` with a local-disk implementation. The upload writes a `media_asset` row (the entity already existed) and compensates by deleting the stored file if the save fails. OpenAPI and `packages/api-client/src/schema.d.ts` regenerated; the diff is additive only.
- **Files changed:** `api/src/DreamyLearn.Api/Features/Media/` (MediaEndpoints.cs, MediaSniffer.cs, MediaRequests.cs, IMediaStorage.cs, LocalMediaStorage.cs), `api/src/DreamyLearn.Api/Program.cs` (one storage registration, one `MapMediaEndpoints()` line), `api/tests/DreamyLearn.Api.Tests/Media/` (MediaSnifferTests, LocalMediaStorageTests, MediaUploadTests, MediaAuthorizationTests, plus helper MediaTestFiles.cs), `api/openapi/DreamyLearn.Api.json`, `packages/api-client/src/schema.d.ts`, `.gitignore` (`media-data/`), this card.
- **Static checks + results:**
  - `dotnet build api/DreamyLearn.slnx`: 0 warnings, 0 errors.
  - `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0 (after renaming sniffer fields to `_`-prefixed, per IDE1006).
  - `pnpm lint`: 0 errors. One pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx` (react-refresh), not touched by this task.
  - `pnpm format:check`: OK.
  - `check_docs.py`: OK (107 docs valid).
  - `pnpm api:generate`: OK (after `pnpm install --frozen-lockfile`; lockfile unchanged).
  - Tests written, not run (per card).
- **Deviations from the card:**
  - Branch base: the card exists only on `milestone/m4`, so the worktree branch was fast-forwarded to `milestone/m4` (fa48951) before starting.
  - Unknown `voiceId` returns 400 `voice_not_found` (the card gave no code; without the check the FK violation would surface as a 500).
  - Body limit: the endpoint raises `IHttpMaxRequestBodySizeFeature` to 3 MB + 64 KB; the global Kestrel 256 KB limit is kept for all other routes.
  - Upload response is 201 with no Location header (there is no GET-by-id endpoint).
  - `MediaAsset` has no timestamp column and `Data/` is outside `owns`, so "newest first" orders by `Id` descending, with ids from `Guid.CreateVersion7()`.
  - Added the helper `Media/MediaTestFiles.cs` (inside the owned test folder).
- **Notes for the next agent:**
  - Form files are buffered by ASP.NET's form reader (to a temp file above 64 KB) and then copied to storage; nothing is read into a string.
  - New error codes (`missing_file`, `invalid_kind`, `invalid_locale`, `invalid_voice_id`, `file_too_large`, `unsupported_media`, `voice_not_found`) still need EN/VI strings in `apps/kids/src/shared/api/error-codes.ts` (api-feature step 7), which is outside `owns`.
  - Suggest a `created_at` column (migration) before relying on ordering; the UUIDv7 ordering is reasoned, not yet test-verified.
  - Integration tests write to `./media-data` under the test bin folder; nothing cleans it up.
  - `durationMs` is always null; re-encoding and R2 are out of scope, as the card says.
