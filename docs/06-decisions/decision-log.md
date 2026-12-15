---
category: decisions
title: "Decision log"
status: living
updated: 2026-12-15
related:
  - 01-product/vision-and-decisions.md
  - 01-product/open-questions.md
---

# Decision log

Newest first. Each entry: date, decision, why, and where the details live.

| Date | Decision | Why | Details |
|---|---|---|---|
| 2026-12-15 | Coding standards: clean, modular, reusable, clear names, minimal *why*-comments; refactor only behind green tests | Keep code maintainable by one developer + AI agents without breaking existing behavior | [Coding standards](../07-engineering/coding-standards.md) · [Testing](../07-engineering/testing-and-refactoring.md) |
| 2026-12-15 | Every doc carries front-matter metadata (category, title, status, updated, related) | Category and status are visible inside each file, not only from its folder | [docs/README.md](../README.md) |
| 2026-12-15 | Docs are organized into numbered category folders with an index | Keeps project knowledge findable for the developer and all AI agents | [docs/README.md](../README.md) |
| 2026-12-15 | Mascot name **Nunu** | Cute, easy in EN + VI; *"nụ"* = flower bud → *Grow* | [Mascot](../02-brand/mascot-nunu.md) |
| 2026-12-15 | Mascot is a **capybara** | Calm and friendly, matches the no-pressure UX; popular with kids | [Mascot](../02-brand/mascot-nunu.md) |
| 2026-12-15 | Keep "DreamyLearn" as a working name; trademark check before the domain; keep backup names | Avoid a forced rename after launch; "Dream"-prefixed edtech brands exist | [Naming](../02-brand/naming-and-trademark.md) |
| 2026-12-15 | Curriculum: **both** Vietnam GDPT 2018 (Grades 1–2) and Cambridge Pre-A1 Starters | Serves Vietnamese school needs and international English goals | [Curriculum](../03-content/curriculum.md) |
| 2026-12-15 | Voices: the user chooses a voice/accent (human or TTS) or accepts the system's suggestion | Parents have different preferences; TTS covers gaps cheaply | [Audio](../03-content/audio-and-voices.md) |
| 2026-12-15 | Art: AI-generated + cleanup now; hire an artist when budget or an investor allows | No budget yet | [Mascot](../02-brand/mascot-nunu.md) |
| 2026-12-15 | Hosting: Cloudflare first, cheapest (Pages + R2 + Tunnel + small VPS) | Lowest cost; a CDN close to Vietnam | [Hosting](../04-architecture/hosting.md) |
| 2026-12-15 | MVP playable islands: **Language + Math** | The two subjects parents value most | [Scope](../01-product/mvp-scope-and-roadmap.md) |
| 2026-12-15 | **English is the default** language, Vietnamese switchable | | [Bilingual](../03-content/bilingual-model.md) |
| 2026-12-15 | Stack B: **React + Vite PWA + ASP.NET Core Minimal API + PostgreSQL** | Low server resources, high performance, grows well; offline-first suits slow networks | [Tech stack](../04-architecture/tech-stack.md) |
| 2026-12-15 | Login: parent account + kid profiles | Privacy-friendly, no child email | [Data model](../04-architecture/data-model.md) |
| 2026-12-15 | Content: admin CMS + AI drafting, teachers/partners as authors, human review | Scale content safely | [Content workflow](../03-content/content-workflow.md) |
| 2026-12-15 | Free MVP | Validate with real families before monetizing | [Vision](../01-product/vision-and-decisions.md) |
| 2026-12-15 | Bilingual EN + VI | Vietnamese families plus English learning | [Bilingual](../03-content/bilingual-model.md) |
| (earlier session) | Hybrid world map + dashboard, cute 3D cartoon style, ages 6–8, desktop/tablet/mobile | See the session summary | [Session summary](../00-ideas/DreamyLearn_Session_Summary.md) |
