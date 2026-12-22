---
category: delivery
title: "M8-01 Nunu pictures in the app"
status: in-progress
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-01
milestone: M8
feature: M8-FA
type: build
wave: 1
depends_on: []
model: main
owns: [apps/kids/public/art/nunu/, apps/kids/src/shared/ui/NunuPicture.tsx, docs/02-brand/assets/]
---

# M8-01 Nunu pictures in the app

## Goal
Nunu replaces the grey boxes everywhere. Covers the M2 follow-up "Nunu pose cutouts".

## Files
| File | Purpose |
|---|---|
| `docs/02-brand/assets/nunu-poses-v1/*.png` | Clean cutouts from character sheet v2: `wave`, `point`, `clap`, `think`, `thumb`, `sleep`, `stand` |
| `apps/kids/public/art/nunu/<pose>-v1.webp` | App pictures, 480 px high, ≤ 30 KB each |
| `apps/kids/src/shared/ui/NunuPicture.tsx` | `NunuPicture({ pose, label, className })`; `label=''` makes it decorative; fixed width and height so nothing jumps |
| every user of `ArtPlaceholder` | Use `NunuPicture`; then delete `ArtPlaceholder` |

## Steps
1. Cut out the poses: no paper-colored fringe, no floor shadow, the bird's white belly intact, no watermark. Check them on `paper`, on the sea color and on dark.
2. Poses: question = `think`, right = `clap`, try again = `thumb`, lesson end = `clap`, break and time-up = `sleep`, waiting = `stand`, "you are here" = `point`.
3. `/art/` is already cached by the service worker (at most 80 files). Confirm that one full visit with the new files stays under 80. Load all lesson poses when a lesson opens, so feedback also works offline.

## Tests to write
| Test file | Asserts |
|---|---|
| `shared/ui/NunuPicture.test.tsx` | right file per pose; label becomes the alt text; empty label hides it from screen readers |
| existing screen tests | still find Nunu by the same labels |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
_Filled in when the card is done._
