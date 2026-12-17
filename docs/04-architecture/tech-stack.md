---
category: architecture
title: "Tech stack & repo layout"
status: decided
updated: 2026-12-17
related:
  - 04-architecture/overview.md
  - 04-architecture/hosting.md
---

# Tech stack & repo layout

**Decision (stack B):** a React + Vite PWA frontend, an ASP.NET Core Minimal API backend and PostgreSQL. Chosen for low server resources, high performance, room to grow (schools, reports, roles) and strong AI-agent support. See the [decision log](../06-decisions/decision-log.md).

## Frontend: `apps/kids` (child PWA) and `apps/admin` (CMS)
| Concern | Choice | Why |
|---|---|---|
| Build | **Vite + React + TypeScript** | Small bundles, fast dev, very familiar to AI agents |
| PWA / offline | `vite-plugin-pwa` (Workbox) | App-shell caching, runtime caching for packs |
| Local data | Dexie (IndexedDB) | Progress queue, cached profile, settings |
| Server data | TanStack Query | Caching, retries, offline-aware |
| Routing | React Router | Simple |
| State | Zustand | Tiny |
| Styling | Tailwind CSS + design tokens | Palette and typography from the session summary |
| Motion | CSS first; `motion` lazy-loaded only for celebrations | Keeps the bundle small |
| i18n | i18next (`en` default, `vi`) | No hard-coded UI strings |
| Fonts | Baloo 2 + Nunito, self-hosted, Latin + Vietnamese subsets | No Google Fonts calls; Vietnamese diacritics render correctly |

- The admin CMS is a separate SPA: desktop-first, **not** offline-cached and never bundled into the kids app.
- **Why not Next.js:** the kids app sits behind a login and must work offline, which suits a client-side PWA. SEO matters only for a public landing page, which can be a simple static page.
- **Later:** wrap the kids PWA with **Capacitor** for the Play Store and App Store, with no rewrite.

## Backend: `api/`
| Concern | Choice |
|---|---|
| Runtime | **.NET 10, ASP.NET Core Minimal API** |
| Data | EF Core + Npgsql (PostgreSQL) |
| Auth | Parents and staff: email + password (ASP.NET Core Identity hashing) → short JWT access token + refresh token. A kid profile is a scope inside the parent session |
| API contract | OpenAPI → generated TS client (`packages/api-client`) |
| Background jobs | Hosted service + DB-backed queue (TTS generation, pack building) |
| Footprint | Trimmed small container, workstation GC (`DOTNET_gcServer=0`). Native AOT optional later (EF Core AOT support is limited) |

## Shared packages
- `packages/lesson-schema`: JSON Schema + TS types for lesson packs (single source of truth)
- `packages/api-client`: generated from OpenAPI
- `packages/ui`: shared tokens and components (buttons, cards, island card, reward badge)

## Repository layout
```
/apps/kids            React+Vite PWA (child experience)
/apps/admin           React+Vite CMS
/api/DreamyLearn.Api  ASP.NET Core Minimal API
/api/DreamyLearn.Api.Tests
/packages/lesson-schema
/packages/api-client
/packages/ui
/content/seed         seed lesson sources for local dev
/infra                docker-compose, Cloudflare Tunnel config, backup scripts
/docs                 all documentation, by category (see docs/README.md)
```
JS side: **pnpm workspaces**. .NET side: one solution under `/api`.
