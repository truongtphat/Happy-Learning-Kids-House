---
category: delivery
title: "M10-07 Live preview inside the editor"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-07
milestone: M10
feature: M10-FC
type: build
wave: 4
depends_on: [M10-04, M10-05]
model: main
owns: [apps/kids/src/features/preview/, apps/kids/public/_headers, apps/kids/vite.config.ts, apps/admin/public/_headers, apps/admin/src/features/preview/]
---

# M10-07 Live preview inside the editor

## Goal
While editing, the author plays the lesson exactly as a child sees it. Approved by the user as [choice 5](../../../02-brand/redesign-plan.md#4-rule-changes).

## Changes
| Part | Change |
|---|---|
| Studio `LivePreview` | An `<iframe>` with the kids app's `/preview`, phone-sized, with an EN/VI switch and Play again. Sends the draft after a short pause in typing. Only a draft that passes the schema is sent; otherwise the last good one stays |
| Kids `/preview` | Accepts the lesson from the window that contains it as well as from the one that opened it, only from the Studio's address. New fields: language and which activity to show |
| Pictures | Stored pictures travel with the message as files, because the kids app has no staff sign-in; it shows them as blob addresses. Seed pictures load as today |
| Kids `_headers` | `/preview` alone gets `frame-ancestors <Studio address>`; everything else keeps `'none'`. The address comes from `VITE_ADMIN_ORIGIN` at build time; without it `/preview` also stays `'none'` |
| Kids service worker | `/preview` is taken out of its page fallback. Otherwise it would answer with the saved start page, whose header forbids embedding |
| Studio `_headers` (new) | The Studio has no security headers yet: the same strict set as the kids app, plus `frame-src` for the kids address and `connect-src` for the API |
| "Preview" button | Stays, for small screens |

## Rules
- Two Content-Security-Policy headers on one page add up and the stricter wins, so the `/preview` rule must first remove the general one.
- The iframe gets `sandbox="allow-scripts allow-same-origin"` and no permissions. It can write nothing: `/preview` still saves no progress.

## Tests to write
| Test file | Asserts |
|---|---|
| `use-preview-lesson.test.ts` | parent window accepted; wrong address and wrong window ignored; pictures replaced and released |
| `LivePreview.test.tsx` | waits for "ready"; sends to the kids address only; keeps the last good draft |
| headers test | `/preview` names exactly the Studio; every other path says `'none'`; no address set → `'none'` everywhere |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0
- `pnpm --filter kids build`, then `size` → ≤ 150 KB

## Report

Done 2026-12-23.
- Checked in Chromium with both apps built and served with their generated `_headers`, with the kids service worker already installed: the preview plays, follows typing, activity and language, shows pictures from the library, and keeps the focus in the form. It saves no progress and not the language either. Another site can embed neither `/preview` nor `/`; the Studio can embed only `/preview`.
- The headers for Cloudflare are written at build time by `tooling/kids-headers.ts` and `tooling/studio-headers.ts`. **For the deployment (M3-11):** build the kids app with `VITE_API_URL` and `VITE_ADMIN_ORIGIN` and the Studio with `VITE_API_URL` and `VITE_KIDS_ORIGIN`, otherwise the preview and the API stay closed.
- Besides `owns`: `LessonRun` and `createSession` got `startAt` and `fileUrls` (optional, used by the preview only).
- The live preview is shown from 1200 px; below that the "Preview" button opens it in a new tab, now also with library pictures.
- Kids initial JS 132.67 kB of 150.
