---
category: delivery
title: "M4-07 Lesson preview in the real player"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/content-workflow.md
  - 04-architecture/overview.md
  - 08-delivery/tasks/m4/m4-13-admin-lessons.md
id: M4-07
milestone: M4
feature: M4-FF
type: build
wave: 9
depends_on: [M4-03, M4-13]
model: haiku
owns: [apps/kids/src/features/preview/, apps/kids/src/app/routes.tsx, apps/admin/src/features/preview/, apps/admin/src/features/lessons/VersionScreen.tsx, apps/admin/src/locales/, apps/kids/src/locales/, apps/kids/src/features/lesson-player/LessonRun.tsx, apps/kids/.env.example, apps/admin/.env.example]
---

# M4-07 Lesson preview in the real player

## Goal
A reviewer (or author) previews a version in the real kids player before approving. The review flow itself (submit, request changes with a note, publish) exists in M4-13; this card adds only the preview.

## Design decisions (do not change)
- Kids app gets a lazy route `/preview` (outside the first-screen bundle: `pnpm --filter kids size` must stay ≤ 150 KB). It renders the existing lesson player with a lesson object received by `window.postMessage` from `window.opener`.
- Security: accept a message only if `event.origin` equals `import.meta.env.VITE_ADMIN_ORIGIN` (document it in `.env.example`, placeholder only) **and** `event.source === window.opener`; validate the payload with `validateLessonPack` from `lesson-schema`; invalid → show the error list, never render. The route writes **no progress**, no sync event, no IndexedDB queue entry. Show a calm banner "Preview, nothing is saved" (i18n EN+VI).
- Images and audio in a preview resolve to the media URLs already in the content; a missing file falls back as normal.
- Admin `VersionScreen` gets a "Preview" button (opens `${VITE_KIDS_ORIGIN}/preview` with `window.open`, then posts the version content on a `preview-ready` message from the kids window, target origin = kids origin). Button visible to every staff role.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/preview/PreviewScreen.tsx`, `use-preview-lesson.ts` | route + message hook |
| `apps/kids/src/app/routes.tsx` | lazy `/preview` route |
| `apps/admin/src/features/preview/open-preview.ts` | open window + post logic |
| `apps/admin/src/features/lessons/VersionScreen.tsx` | the button |
| both `locales/en.json`, `vi.json` | strings, both languages |
| tests beside each file | below |

## Steps
1. Hook with origin/source checks first (pure-ish, testable), then screen reusing the player, then the admin button.
2. i18n keys in EN and VI in the same change (`// TODO(review-vi)` is not possible in JSON: list them in the report).

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `use-preview-lesson.test.ts` | wrong origin ignored; wrong source ignored; invalid lesson gives errors; valid lesson accepted |
| `PreviewScreen.test.tsx` | banner shown; no progress write (mock the progress service, expect not called) |
| `open-preview.test.ts` | posts content to the kids origin only after `preview-ready` |

## Static checks
`pnpm lint` · `pnpm format:check` · `pnpm typecheck` · `pnpm --filter kids size` ≤ 150 KB · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
Changing review statuses or notes, device-frame emulation, offline preview.

## Report (filled in by the sub-agent)
