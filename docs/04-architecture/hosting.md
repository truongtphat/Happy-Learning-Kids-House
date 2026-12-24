---
category: architecture
title: "Hosting"
status: decided
updated: 2026-12-24
related:
  - 04-architecture/tech-stack.md
  - 04-architecture/infrastructure.md
  - 01-product/open-questions.md
---

# Hosting: Cloudflare-first, cheapest

**Decision:** Cloudflare first, at the lowest possible cost (~€0–5/month for the MVP).

What is really built and what is missing: [infrastructure](infrastructure.md).

## In plain words
- The kids app, the CMS, lessons, images and audio are **files**, so Cloudflare can store and deliver them **for free**.
- The **API** is a running program (login, saving progress). It needs a computer that stays on 24/7, called a **server**. **Cloudflare cannot run .NET**, so we rent a small server elsewhere and connect it safely to Cloudflare with **Cloudflare Tunnel**.
- Thanks to the offline-first design, children can keep playing even if the server is slow or briefly down.

## Services
| Piece | Service | Expected cost |
|---|---|---|
| Kids PWA + Admin SPA | **Cloudflare Pages** | Free |
| Lesson packs, images, audio | **Cloudflare R2** + CDN (no egress fees) | Free tier (~10 GB) |
| DNS, TLS, caching, basic WAF | Cloudflare | Free |
| .NET API + PostgreSQL | **One small VPS** with Docker Compose, exposed only through **Cloudflare Tunnel** (no open ports) | See the server options below |
| Database alternative | Neon free-tier Postgres (keeps the VPS stateless) | Free |
| Backups | Nightly `pg_dump` → R2 | Free tier |
| Email (sign-up / reset) | Free-tier transactional email provider | Free at MVP volume |
| TTS | Azure Speech or Google Cloud TTS free tiers | Free at MVP volume |

> Verify current free-tier limits and prices before signing up. They change.

## Server options (decide at M3)
| Option | Cost | Trade-off |
|---|---|---|
| **Oracle Cloud Always Free** (ARM VM) | $0 | Free forever, but sign-up can fail, free machines are sometimes unavailable, and Oracle may reclaim idle ones |
| **Hetzner** small cloud server | ~€4–5/month | Cheap, reliable, simple; Singapore region is close to Vietnam |

**Do not choose yet:** both options may store family data outside Vietnam, which may need a filing; wait for the lawyer ([checklist](../05-policies/privacy-notice.md#legal-checklist)).

Suggestion: try Oracle Free first and switch to Hetzner if it causes trouble. With Docker, moving takes about an hour.

## Trade-off note
A $0 *all-Cloudflare* backend would mean Workers (TypeScript) + D1 (SQLite). We chose .NET for long-term growth, so the API needs a VPS. The cost is about €0–5/month, and the API stays portable to any host.
