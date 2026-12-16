---
category: architecture
title: "Architecture overview"
status: decided
updated: 2026-12-17
related:
  - 04-architecture/tech-stack.md
  - 04-architecture/data-model.md
  - 04-architecture/hosting.md
---

# Architecture overview (offline-first)

```
┌──────────────── Child device: Kids PWA ────────────────┐
│ App shell (service-worker cached → instant start)       │
│ Lesson packs (JSON + WebP/AVIF + Opus) in Cache Storage  │
│ Progress events queue in IndexedDB ── background sync ──┼──► API (.NET)
└─────────────────────────────────────────────────────────┘        │
        ▲ download once, replay offline                            ▼
  Cloudflare CDN ◄── R2 bucket (published packs & media)       PostgreSQL
                         ▲                                          ▲
                         └──── publish ── Admin CMS (SPA) ──────────┘
                                          AI draft · TTS generation · review
```

## Key rules
- **Play is local.** Answer checking, stars and XP are computed on the device. Events are queued in IndexedDB and synced later.
- **Content is static.** Published lessons are immutable, versioned [lesson packs](../03-content/lesson-pack-format.md) on R2/CDN, cached forever with no server work per request.
- **The API is small.** It handles auth, profiles, progress sync, the catalog and the CMS. Most child traffic never reaches it.
- **Prefetch.** On Wi-Fi or a good connection, prefetch the next 1–2 lesson packs in the child's path.
- **Pre-rendered art** (images: 3D characters, 2D watercolor backgrounds) with CSS animation on top. No real-time WebGL in the MVP.

## Progress sync
`POST /sync` sends a batch of events plus a `since` cursor and returns server-side progress and rewards since that cursor. Events are **idempotent by client-generated UUID**. Merge rule: `best_stars = max`, and completions are never undone. Details in the [data model](data-model.md).

## Performance budgets (enforced in CI where possible)
| Item | Budget |
|---|---|
| Kids app JS (initial, gzipped) | ≤ 150 KB |
| First meaningful screen on the 3G test profile (750 kbit/s down, 250 kbit/s up, 300 ms RTT) | ≤ 3 s (repeat visit from the service worker: ≤ 1 s) |
| One lesson pack (one language + voice) | ≤ 800 KB, typically 300–500 KB |
| Images | AVIF/WebP, responsive sizes, blurred placeholder first |
| Audio | Opus/WebM ~24–32 kbps mono (AAC/M4A fallback for old iOS) |
| Animations | 60 fps on a low-end Android tablet; honor `prefers-reduced-motion` |
