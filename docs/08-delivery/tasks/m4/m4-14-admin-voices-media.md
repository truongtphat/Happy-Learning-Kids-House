---
category: delivery
title: "M4-14 Admin voices and media library screens"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/tasks/m4/m4-04-media-upload.md
  - 08-delivery/tasks/m4/m4-05-voice-catalog.md
  - 08-delivery/tasks/m4/m4-13-admin-lessons.md
id: M4-14
milestone: M4
feature: M4-FC
type: build
wave: 5
depends_on: [M4-13, M4-04, M4-05]
model: haiku
owns: [apps/admin/src/app/AppLayout.tsx, apps/admin/src/features/voices/, apps/admin/src/features/media/, apps/admin/src/app/routes.tsx, apps/admin/src/locales/]
---

# M4-14 Admin voices and media library screens

## Goal
Admins manage voices (`/voices`); authors upload and browse media (`/media`). It runs after M4-13 because both edit `routes.tsx` and the locale files.

## Design decisions (do not change)
- Voices: table (name, locale, kind, accent, active) + form (create/edit) for admins; other roles see a read-only table. "Deactivate" calls `DELETE` (soft). Form fields follow the server validator in `Features/Voices/VoiceRequests.cs`: TTS voices require a provider voice id, human voices must not have one; `sampleUrl` is not editable here.
- Media: file input (accept `image/png,image/jpeg,image/webp,audio/ogg,audio/mpeg,audio/mp4`), kind and locale selectors, size check before upload (image ≤ 2 MB, audio ≤ 3 MB, show the limit), `multipart/form-data` with `fetch` through the client's FormData support. List with filters kind/locale; show kind, locale, size and the key. No previews (media is not publicly served yet).
- Upload error codes shown with mapped messages: `unsupported_media`, `file_too_large`, `missing_file`, `invalid_kind`, `invalid_locale`, `voice_not_found`; add them to `shared/api/error-codes.ts` (this card may edit that file and its test) with EN and VI strings.
- Add the `Voices` and `Media` entries to `NAV_ITEMS` in `app/AppLayout.tsx` (keys `nav.voices`, `nav.media`). Nav links appear per role (voices: all can view, admin edits; media: authors and admins upload).

## Files
| File | Purpose |
|---|---|
| `features/voices/voices-api.ts`, `VoiceListScreen.tsx`, `VoiceForm.tsx` (+ tests) | voices UI |
| `features/media/media-api.ts`, `MediaLibraryScreen.tsx`, `UploadForm.tsx`, `upload-rules.ts` (+ tests) | media UI; `upload-rules.ts` is pure size/type checks |
| `shared/api/error-codes.ts` (+ test) | new codes |
| `app/routes.tsx` | two route entries |
| `locales/en.json`, `vi.json` | `voices.*`, `media.*` keys |

## Steps
1. Pure helpers first (`upload-rules.ts`, voice form validation mirroring the server).
2. Read `api/openapi/DreamyLearn.Api.json` for the exact request shapes.
3. Screens, then routes and strings (EN + VI together).

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `upload-rules.test.ts` | size limits per kind, wrong type refused, empty file refused |
| `VoiceForm.test.tsx` | TTS requires provider id, human forbids it, submit payload |
| `VoiceListScreen.test.tsx` | read-only for author/reviewer, edit/deactivate buttons for admin |
| `UploadForm.test.tsx` | blocks oversized file before calling the API, shows a mapped server error |
| `MediaLibraryScreen.test.tsx` | filters change the request, empty state |

## Static checks
- `pnpm --filter admin typecheck` · `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → all pass

## Out of scope
Audio playback or image previews, deleting media, editing `sampleUrl`, TTS generation (M4-08), R2.

## Report (filled in by the sub-agent)
- **Summary:** Voices screen (`/voices`: admin create/edit/deactivate, other roles read-only) and media library (`/media`: kind/locale filters, admin/author upload with client-side size and type checks before the call). Upload and voice error codes map to EN/VI strings through `shared/api/error-codes.ts`. Nav links added. Tests written, not run (the gate runs them).
- **Files changed:** `apps/admin/src/features/voices/` (voices-api.ts, voice-form-rules.ts, VoiceListScreen.tsx, VoiceForm.tsx + 2 tests), `apps/admin/src/features/media/` (media-api.ts, upload-rules.ts, MediaLibraryScreen.tsx, UploadForm.tsx + 3 tests), `apps/admin/src/shared/api/error-codes.ts` (+ test), `apps/admin/src/app/routes.tsx`, `apps/admin/src/app/AppLayout.tsx`, `apps/admin/src/locales/en.json`, `apps/admin/src/locales/vi.json`.
- **Static checks + results:** `pnpm --filter admin typecheck` pass; `pnpm lint` 0 errors (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched); `pnpm format:check` pass; `check_docs.py` 111 docs valid.
- **Deviations from the card:**
  - `MediaAssetResponse` has no locale field, so the list shows kind, size and key only. The locale filter still goes to the server.
  - The upload form has no voice selector (the card did not ask for one). The server accepts an optional `voiceId`.
  - Voice-specific server codes (`invalid_voice`, `voice_exists`, `not_found`) are not in the card's list, so they show the generic message.
  - The loading logic is a `useEffect` in each screen, not a shared hook. The lessons `useLoadable` is private to `lesson-hooks.ts`, which is outside `owns`.
  - The VI strings are drafts. JSON cannot carry `// TODO(review-vi)`, so they need native review.
- **Notes for the next agent:**
  - Locale selects show the raw codes `en` and `vi`.
  - Voice list and voice form map errors through the generic `describeApiError`.
  - The upload POST passes a `FormData` body through `as never`, because the generated client has no request body for `/staff/media`. Regenerate the client if that changes.
  - Pre-existing lint warning in kids `ItemPicture.tsx` still open (M2 follow-up).
