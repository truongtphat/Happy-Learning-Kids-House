---
category: product
title: "Vision & key decisions"
status: decided
updated: 2026-12-22
related:
  - 01-product/mvp-scope-and-roadmap.md
  - 06-decisions/decision-log.md
  - 00-ideas/DreamyLearn_Session_Summary.md
---

# Vision & key decisions

> The source of truth for **what** we build. Details live in the linked docs. The history of each decision is in the [decision log](../06-decisions/decision-log.md).

**DreamyLearn** (working name) makes learning feel like an adventure for children aged 6–8. Children explore a world of learning islands with **Nunu the capybara**, complete short lessons and earn kind rewards. Tagline: *Play • Learn • Grow*.
Visual/UX direction: [session summary](../00-ideas/DreamyLearn_Session_Summary.md).

## Key decisions

| Topic | Decision | Details |
|---|---|---|
| Audience | Children 6–8; parents own the accounts | |
| Languages | **Bilingual EN + VI**, **English by default**; switchable per child profile | [Bilingual model](../03-content/bilingual-model.md) |
| Business model | **Free MVP**: no payments, no ads, no trackers | |
| MVP scope | The world map shows all 5 islands; **Language + Math Islands** are playable end-to-end; the others show a friendly "Coming soon" | [MVP scope & roadmap](mvp-scope-and-roadmap.md) |
| Login | **An adult opens the app for each child**, for a time they choose (access pass). Parent account + kid profiles (avatar, optional picture-PIN); children never sign in; without an account only demo lessons | [Child access spec](child-access-spec.md) |
| Content | **Admin CMS with AI-assisted drafting**, human review before publish; **teachers/partners can be authors** | [Content workflow](../03-content/content-workflow.md) |
| Audio | **Human-recorded and AI TTS voices**; the user picks a voice and English accent or accepts the system's suggestion | [Audio & voices](../03-content/audio-and-voices.md) |
| Curriculum | **Both** Vietnam GDPT 2018 (Grades 1–2) and Cambridge Pre-A1 Starters | [Curriculum](../03-content/curriculum.md) |
| Art | **AI-generated + manual cleanup** for the MVP; hire an artist when there is budget or an investor | [Mascot](../02-brand/mascot-nunu.md) |
| UX/UI | Works on **phone, iPad (tablet-first) and desktop**; one task and one primary action per screen; large targets and text; icon + label + audio | [UX/UI guidelines](../02-brand/ux-ui-guidelines.md) |
| Colors | **Calm, low-saturation, mostly neutral** palette, color only with meaning; eye-health features (break reminder, time limit) | [Color & eye comfort](../02-brand/color-and-eye-comfort.md) |
| Mascot | **Nunu the capybara** | [Mascot](../02-brand/mascot-nunu.md) |
| Name | "DreamyLearn" is a working name; **trademark check before buying a domain** | [Naming & trademark](../02-brand/naming-and-trademark.md) |
| Stack | **React + Vite PWA**, **ASP.NET Core Minimal API**, **PostgreSQL** | [Tech stack](../04-architecture/tech-stack.md) |
| Hosting | **Cloudflare first, cheapest possible** (~€0–5/month) | [Hosting](../04-architecture/hosting.md) |
| Team | Solo developer + AI agents (Claude, Gemini, Codex) | [AGENTS.md](../../AGENTS.md) |

## Guiding constraints
1. **Works on slow networks.** The child never waits on the server during play.
2. **Runs on low-end devices.** Cheap Android tablets and phones must stay smooth.
3. **Cheap to host.** The MVP target is about $0–6/month.
4. **Grows without a rewrite.** The same code later supports schools, more islands, payments and app-store builds.
5. **Child-safe by design.** See [child safety & privacy](../05-policies/child-safety-and-privacy.md).
