---
category: product
title: "MVP scope & roadmap"
status: decided
updated: 2026-12-22
related:
  - 01-product/vision-and-decisions.md
  - 01-product/open-questions.md
---

# MVP scope & roadmap

## In scope
- World map with all 5 islands. **Language Island** and **Math Island** are playable; Logic, Science and Stories show a friendly "Coming soon" (not a frustrating lock).
- Level 1 content for both playable islands, in EN + VI.
- Parent account + kid profiles, progress sync, rewards, a simple parent dashboard.
- Admin CMS for authoring, AI drafting, review and publishing.

## Out of scope for the MVP
Games page, Stories/Science/Logic content, payments, leaderboards, teacher/class accounts, native app-store builds, real-time 3D.

## Milestones

| # | Milestone | Done when |
|---|---|---|
| M0 | **Foundations** | Monorepo scaffold, CI (lint, typecheck, tests, bundle-size check), `AGENTS.md`, lesson JSON Schema v1 |
| M1 | **Visual identity** | Logo, Nunu character sheet, palette/tokens, world-map art, island landmarks; designs for Home, Island (Subject) and Lesson screens |
| M2 | **Kids player (offline, no backend)** | Map → island → level path → lesson with all 5 activity templates, loading seed packs; EN/VI switch; voice fallback; works in airplane mode |
| M3 | **API + accounts + sync** | Parent sign-up/login, kid profiles + picture-PIN, catalog, idempotent `/sync`, deployed through Cloudflare Tunnel |
| M4 | **CMS** | Lesson editor, AI draft, review/publish, TTS job, human-audio upload, pack build to R2 |
| M5 | **Content** | Language Island Level 1 (~10 lessons: letters, first words) and Math Island Level 1 (~10 lessons: counting 1–10, comparing, simple addition), EN + VI |
| M6 | **Parent area + polish** | Parent dashboard (time, lessons, skills), rewards page, celebrations, accessibility pass, budgets met on throttled 3G and a low-end Android device |
| M7 | **Pilot** | An adult opens the app for each child ([spec](child-access-spec.md)); 5–10 families; observe kids using it independently; fix the top issues |

M0 (code) and M1 (art) can run in parallel.

## Pilot success signals
- A 6–8-year-old starts and finishes a lesson **without adult help**.
- Lesson start → first interaction < 2 s on a repeat visit, even on a slow network.
- Kids open a second lesson on their own; parents say they would keep using it.
- Zero crashes or lost progress when the network drops mid-lesson.
