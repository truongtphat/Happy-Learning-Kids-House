---
category: architecture
title: "Architecture overview"
status: decided
updated: 2026-12-24
related:
  - 04-architecture/system-flows.md
  - 04-architecture/module-map.md
  - 04-architecture/design-patterns.md
  - 04-architecture/tech-stack.md
  - 04-architecture/data-model.md
  - 04-architecture/infrastructure.md
---

# Architecture overview

DreamyLearn is **offline-first**: a child plays from files on the device, and the server is only needed to sign in, to save progress and to make lessons.

**Read next:** [journey of a lesson](lesson-journey.md) (from the author to the child and back to the parent) · [flows](system-flows.md) (what happens step by step) · [module map](module-map.md) (where the code is) · [patterns](design-patterns.md) (how it is built and why) · [tech stack](tech-stack.md) · [data model](data-model.md) · [infrastructure](infrastructure.md).

## The system
Solid lines work today. Dashed lines are decided but not built, because nothing is deployed yet ([what is missing](infrastructure.md#built-and-planned)).

```mermaid
flowchart TB
  child(["Child, 6 to 8"])
  adult(["Parent"])
  staff(["Author, reviewer, admin"])
  subgraph device["Family device"]
    kids["Kids app<br/>React PWA, includes the parent area"]
    idb[("IndexedDB<br/>progress, settings")]
    cache[("Cache Storage<br/>lesson packs, art")]
  end
  studio["Studio<br/>React app"]
  subgraph server["Server"]
    api["API<br/>.NET Minimal API"]
    db[("PostgreSQL")]
    files[("Pack and media folder")]
  end
  cdn["Cloudflare R2 and CDN"]
  tts["Speech service"]
  llm["AI drafting service"]
  child --> kids
  adult --> kids
  staff --> studio
  kids --> idb
  kids --> cache
  kids -->|"sign-in, sync"| api
  studio -->|"lessons, media, voices"| api
  api --> db
  api --> files
  files -.-> cdn
  cdn -.->|"packs"| kids
  api -.-> tts
  api -.-> llm
```

**Today the kids app gets its packs from its own website**, built from `content/` ([flow](system-flows.md#content-from-the-repository)). A lesson published in the Studio is stored on the server but does not reach children until hosting connects the two.

## Key rules
| Rule | Why |
|---|---|
| **Play is local.** Answers, stars and XP are worked out on the device; events wait in IndexedDB | A child never waits for a network, and never loses a finished lesson |
| **Content is static.** A published lesson is an unchangeable, numbered [pack](../03-content/lesson-pack-format.md) | It can be stored for ever, and the server does no work per lesson played |
| **The API is small:** sign-in, children, sync, Studio | One small, cheap server is enough |
| **Prefetch** of the next two lessons on a good connection | The next lesson starts at once, also offline |
| **Drawn art with CSS movement**, no 3D engine | Works on old tablets |

## Performance budgets
| Item | Budget | Checked by |
|---|---|---|
| Kids app JS (first load, gzipped) | ≤ 150 KB | `size-limit` in CI |
| First useful screen on the 3G profile (750 kbit/s down, 250 kbit/s up, 300 ms) | ≤ 3 s; again from the device ≤ 1 s | `e2e/perf.spec.ts` |
| One lesson pack (one language and voice) | ≤ 800 KB, usually 300 to 500 KB | Content validator, API when publishing |
| Images | WebP | Image pipeline |
| Audio | Opus/WebM, about 24 to 32 kbit/s, mono | Not built yet |
| Movement | 60 fps on a simple tablet; `prefers-reduced-motion` respected | `ux-review` |
| Database | [Targets](database-design.md#fast) | Planned, M20-01 |
