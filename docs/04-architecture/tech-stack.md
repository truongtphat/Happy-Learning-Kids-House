---
category: architecture
title: "Tech stack"
status: decided
updated: 2026-12-25
related:
  - 04-architecture/overview.md
  - 04-architecture/design-patterns.md
  - 04-architecture/infrastructure.md
---

# Tech stack

**Decision (2026-12-15):** React + Vite as an installable web app, ASP.NET Core Minimal API, PostgreSQL. **Why:** little server power, fast, room to grow, and well known to AI agents ([decision log](../06-decisions/decision-log.md)).

Everything installed is listed here, and nothing else; `check_tech_docs.py` compares this page with the project files. Versions are only in `package.json`, `api/Directory.Packages.props` and `global.json`. Reasons without a decision-log entry were written down on 2026-12-24, after the fact.

## Apps
| Library | Solves | Why this one |
|---|---|---|
| `react`, `react-dom` | User interface | Best known by people and agents, large choice of tools |
| `vite`, `@vitejs/plugin-react` | Build and development server | Fast, small output. Not Next.js: the app is behind a sign-in and must work offline |
| `typescript` | Errors found before running | `strict` everywhere |
| `react-router` | Addresses and loading screens on demand | Its `lazy` keeps the first load small |
| `tailwindcss`, `@tailwindcss/vite` | Styling from our colour and size tokens | Only used classes are shipped |
| `i18next`, `react-i18next` | Texts in English and Vietnamese, set up once in `packages/language` | Plural and fallback built in |
| `dexie` | IndexedDB: queue, results, settings | Safe versions of the local database, little code. `localStorage` only for small settings and counters |
| `vite-plugin-pwa` | Service worker, installing | Creates the Workbox worker from settings |
| `qrcode.react` | Studio: code picture for the authenticator app | Drawn in the browser as SVG, so the secret goes to no other service |
| `@fontsource/baloo-2`, `@fontsource/nunito` | Fonts with Vietnamese letters | From our own server, no call to Google |
| `uqr` | QR code for linking a device | Very small, no dependencies, drawn on the device |

## Shared packages and content tools
| Library | Solves | Why this one |
|---|---|---|
| `zod` | Checks lessons, scenes, catalog while running | Type and check from one definition |
| `openapi-typescript`, `openapi-fetch` | Typed calls to our API | Types come from the API; tiny in the app |
| `sharp` | Resizes and converts pictures to WebP | Fast; only used while building |
| `playwright-core` | Drives a browser in the picture tools | Only on the developer's computer |
| `tsx` | Runs TypeScript scripts | No build step |

## API
| Library | Solves | Why this one |
|---|---|---|
| `Microsoft.EntityFrameworkCore`, `Microsoft.EntityFrameworkCore.Relational`, `Microsoft.EntityFrameworkCore.Design` | Queries and migrations | Typed queries, always with parameters, so no SQL injection |
| `Npgsql.EntityFrameworkCore.PostgreSQL` | PostgreSQL | `jsonb`, `xmin`, array parameters |
| `EFCore.NamingConventions` | `snake_case` names | Readable SQL without quotes |
| `OpenIddict.Server.AspNetCore`, `OpenIddict.Validation.AspNetCore`, `OpenIddict.Validation.ServerIntegration`, `OpenIddict.EntityFrameworkCore` | Auth for AI tools: OAuth with PKCE, tokens in our database | A sign-in protocol is not something to write ourselves. Only these parts: the combined package brings client code whose logging generator breaks the build |
| `ModelContextProtocol.AspNetCore` | The `/mcp` address for AI tools | The official package for the protocol |
| `SkiaSharp`, `SkiaSharp.NativeAssets.Linux.NoDependencies` | Draws uploads of AI tools again as clean WebP | From Microsoft, free for every use (MIT), reads and writes WebP and brings its own files for our Linux server. `ImageSharp` needs a paid licence for some uses |
| `Microsoft.AspNetCore.Authentication.JwtBearer`, `Microsoft.Bcl.Cryptography` | Checks access tokens | Part of the platform; the second is pinned only for a security fix |
| `Microsoft.AspNetCore.OpenApi`, `Microsoft.OpenApi`, `Microsoft.Extensions.ApiDescription.Server` | Describes the API for the client | Written during the build, no running server needed |

**.NET 10 Minimal API** instead of controllers: less code per endpoint, fits [vertical slices](design-patterns.md#api). Password hashing comes from ASP.NET Core Identity, without its tables. **PostgreSQL 18:** strict rules, `jsonb` for lesson content, free, runs anywhere.

## Quality tools
| Library | Solves |
|---|---|
| `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | Tests of logic and components, the way a person uses them |
| `fake-indexeddb` | Tests of the local database |
| `@playwright/test`, `@axe-core/playwright` | Whole journeys in a real browser, accessibility, demo videos |
| `size-limit`, `@size-limit/file` | Stops the build above 150 KB |
| `xunit.v3`, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk` | API tests |
| `Microsoft.AspNetCore.Mvc.Testing`, `Testcontainers.PostgreSql` | API tests against a real, throwaway PostgreSQL |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-plugin-simple-import-sort`, `globals`, `prettier` | One code style, known mistakes |
| `lefthook` | Runs checks before a commit |

`pnpm` workspaces join all JavaScript parts in one repository: a change to a shared package and its users is one commit.

## Decided, not in use
| Library | Decided for | Today |
|---|---|---|
| TanStack Query | Server data | Small hooks do it; the kids app has little server data and 150 KB |
| Zustand | Shared state | `useSyncExternalStore` is enough so far |
| `motion` | Celebrations | CSS does it |
| Capacitor | App stores, later | Not needed for the web app |

Add one only when the simple way hurts, with a decision-log entry.

## Repository layout
```
/apps/kids                  React PWA for children, with the parent area
/apps/admin                 Studio
/apps/landing               Public page, plain HTML
/api/src/DreamyLearn.Api    API
/api/tests                  API tests
/packages                   lesson-schema, api-client, ui, image-pipeline
/content                    Lessons, scenes, art and their tools
/infra                      docker-compose
/docs                       All documentation
```
