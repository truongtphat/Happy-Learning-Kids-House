---
category: delivery
title: "M1-02 Logo and app icon"
status: done
updated: 2026-12-16
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/mascot-nunu.md
id: M1-02
milestone: M1
feature: M1-ART
type: art
wave: 1
depends_on: []
model: user
owns: [docs/02-brand/assets/]
---

# M1-02 Logo and app icon

## Goal
DreamyLearn logo and the PWA app icon.

## Steps
1. Use the `brand-art` skill for the prompt and review.
2. Save the master files in `docs/02-brand/assets/` (`logo-v1.png`, `app-icon-v1.png`, square, ≥ 1024 px, icon with ≥ 10% safe margin for maskable icons).
3. The orchestrator then replaces `apps/kids/public/icon-192.png` / `icon-512.png` (small follow-up card).

## Acceptance criteria
- [x] Readable at 48 px; works on the `paper` background
- [x] Name check from `docs/02-brand/naming-and-trademark.md` not contradicted

## Report (filled in by the user / orchestrator)
- **Summary:** logo and app icon v1 approved by the user 2026-12-16 after a `brand-art` review (tested at 48 px and with the round maskable crop). No text in the art, so the working name stays easy to change. The PWA icons were replaced by the orchestrator in the same change (no follow-up card needed); `icon-512.png` is also marked `maskable`.
- **Files added:** `docs/02-brand/assets/logo-v1.png`, `docs/02-brand/assets/app-icon-v1.png`; replaced `apps/kids/public/icon-192.png`, `icon-512.png`; `apps/kids/vite.config.ts` (maskable entry)
