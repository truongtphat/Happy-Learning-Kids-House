---
category: delivery
title: "M10-05 Media library and voices"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-05
milestone: M10
feature: M10-FC
type: build
wave: 3
depends_on: [M10-02, M10-06]
model: main
owns: [apps/admin/src/features/media/, apps/admin/src/features/voices/]
---

# M10-05 Media library and voices

## Goal
Pictures are chosen by looking at them, and voices by listening.

## Changes
| Part | Change |
|---|---|
| Media library | Picture grid with names; search by name; filter by kind and language; audio as rows with Listen. Today it is a table of storage keys |
| Upload | Drop area and file button; several files at once, each with its own progress and error; the name comes from the file and can be changed before upload |
| Stored pictures | `useMediaFile(id)`: loads the file with the signed-in request and shows it as a blob address, released when it leaves the screen. Loaded only when visible |
| Voices | Compact table; Listen when the voice has a sample; new and edit in a dialog |

## Rules
- No picture address without sign-in: an `<img>` cannot send the access token, so files are always fetched through the client.
- `useMediaFile` is also used by the editor (M10-07).

## Tests to write
| Test file | Asserts |
|---|---|
| existing media and voice tests | stay green without being weakened |
| `use-media-file.test.ts` | blob address is created once and released; a failed load shows the name instead |
| `UploadForm.test.tsx` | several files; one failure does not stop the others |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report

Done 2026-12-23, before M10-04, because the editor shows pictures with `MediaPicture` from this card.
- The kind comes from the file, and only sound asks for a language. Files that are too large or of another type are refused as soon as they are chosen; a failed upload stays in the list to try again.
- "Its own progress" is a text per file ("Uploading…"): `fetch` does not report how much was sent.
- Languages are shown by name ("Vietnamese") instead of by code.
- New `ListenButton` in `shared/ui`. The voices' samples come from their own address, so the Studio's security headers (M10-07) must allow sound from https addresses.
- Existing tests: only the lookup of the file field changed ("File" is now "Choose files"). 176 Studio tests pass. Checked in the browser with the 39 pictures.
