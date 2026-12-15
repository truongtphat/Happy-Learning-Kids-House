---
category: delivery
title: "Roadmap task breakdown (M0–M7)"
status: living
updated: 2026-12-15
related:
  - 01-product/mvp-scope-and-roadmap.md
  - 08-delivery/execution-model.md
  - 08-delivery/status.md
---

# Roadmap task breakdown

Milestone goals: [MVP scope & roadmap](../01-product/mvp-scope-and-roadmap.md). Process: [execution model](execution-model.md).
**Every milestone ends with a Security review task (before the milestone review), using the `security-review` skill; critical/high findings block closing.** See [security](../05-policies/security.md).
**Detailed cards** exist for the current milestone. Later rows are planned and become cards when their milestone starts.
`W` = wave (tasks in the same wave run in parallel). Model: `H` haiku · `S` sonnet · `O` opus · `U` user.

## M0: Foundations (detailed cards ✅)

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M0-01 | Repo tooling: pnpm workspace, TS/ESLint/Prettier base, editorconfig, gitattributes | 1 | – | S | [card](tasks/m0/m0-01-repo-tooling.md) |
| M0-02 | .NET API skeleton: solution, `/health`, analyzers, xUnit | 1 | – | S | [card](tasks/m0/m0-02-api-skeleton.md) |
| M0-03 | `packages/lesson-schema` v1: JSON Schema, TS types, validator, tests | 2 | M0-01 | S | [card](tasks/m0/m0-03-lesson-schema.md) |
| M0-04 | `packages/ui`: design tokens, Tailwind preset, `Button`, tests | 2 | M0-01 | S | [card](tasks/m0/m0-04-ui-tokens.md) |
| M0-05 | Local infra: docker-compose Postgres + API, `.env.example` | 2 | M0-02 | H | [card](tasks/m0/m0-05-local-infra.md) |
| M0-06 | `apps/kids` shell: Vite, PWA, i18n EN/VI, router, Tailwind, tests | 3 | M0-01, M0-04 | S | [card](tasks/m0/m0-06-kids-app-shell.md) |
| M0-07 | `apps/admin` shell: Vite, i18n, router, Tailwind, tests | 3 | M0-01, M0-04 | H | [card](tasks/m0/m0-07-admin-app-shell.md) |
| M0-08 | Seed lesson: one valid sample pack in `content/seed` | 3 | M0-03 | H | [card](tasks/m0/m0-08-seed-lesson.md) |
| M0-09 | CI (GitHub Actions): lint, typecheck, test, build, bundle size, dotnet, docs check, **security (gitleaks, audits, CodeQL, Dependabot)** | 4 | M0-02…M0-08 | S | [card](tasks/m0/m0-09-ci-pipeline.md) |
| M0-10 | Git hooks: lint + format + **secret scan** on staged files | 4 | M0-01, M0-02 | H | [card](tasks/m0/m0-10-git-hooks.md) |
| M0-12 | **Security review**: scanners, secret hygiene, CI security jobs, repo settings | 5 | M0-01…M0-10 | O | [card](tasks/m0/m0-12-security-review.md) |
| M0-11 | Milestone review: full checks, skill review, plan M1 cards, PR | 6 | all M0 incl. M0-12 | O | [card](tasks/m0/m0-11-milestone-review.md) |

## M1: Visual identity
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M1-01 | Nunu character sheet v2 (fixes from v1) with the `brand-art` skill | 1 | – | U |
| M1-02 | Logo + app icon (PWA icon sizes) | 1 | – | U |
| M1-03 | World map + 5 island landmark illustrations | 2 | M1-01 | U |
| M1-04 | Verify tokens against the calm palette + WCAG contrast script (`ux-review` skill gets a `contrast_check` script) | 1 | M0-04 | S |
| M1-05 | Image pipeline script: source PNG → AVIF/WebP sizes + blur placeholders | 1 | M0-01 | S |
| M1-06 | Screen designs: Home, Island, Lesson as clickable low-fi prototypes **at phone, iPad (portrait + landscape) and desktop widths**, reviewed with `ux-review` | 3 | M1-03, M1-04 | S |
| M1-08 | Security review (light: tokens/assets, no code secrets, image metadata stripped) | 4 | all M1 | O |
| M1-07 | Milestone review + plan M2 cards | 5 | all M1 incl. M1-08 | O |

## M2: Kids player (offline, no backend)
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M2-01 | Lesson schema: all 5 activity types + fixtures | 1 | M0-03 | S |
| M2-02 | Pure logic: scoring/stars, voice resolver (with tests) | 1 | M0-03 | S |
| M2-03 | Pack loader: manifest variant selection, Cache Storage, prefetch | 2 | M2-01 | O |
| M2-04 | Audio player hook (uses voice resolver; text fallback) | 2 | M2-02 | S |
| M2-05 | Local progress store (Dexie) + event queue | 2 | M2-02 | S |
| M2-06 | World map screen (islands, progress stars, "Coming soon") | 2 | M1-06 | S |
| M2-07 | Island screen + level path | 3 | M2-06 | S |
| M2-08 | Lesson player shell: activity flow, feedback, Nunu reactions, completion | 3 | M2-03, M2-04, M2-05 | S |
| M2-09 | Activity: listen-and-pick | 4 | M2-08 | S |
| M2-10 | Activity: tap-choice | 4 | M2-08 | S |
| M2-11 | Activity: drag-match (touch + keyboard) | 4 | M2-08 | S |
| M2-12 | Activity: count-objects | 4 | M2-08 | S |
| M2-13 | Activity: sequence | 4 | M2-08 | S |
| M2-14 | Rewards + celebration (reduced-motion aware) | 4 | M2-08 | S |
| M2-15 | Seed packs: 3 Language + 3 Math lessons, EN/VI | 4 | M2-01 | H |
| M2-20 | Eye-health features: 15-min break reminder with Nunu, short-lesson guard | 4 | M2-08 | S |
| M2-16 | E2E: full lesson offline, reload keeps progress, EN/VI switch, **on Playwright phone, iPad and desktop projects** | 5 | M2-09…M2-15, M2-20 | S |
| M2-17 | Perf budget pass on throttled 3G | 5 | M2-09…M2-15 | S |
| M2-21 | **UX review** of all child screens on the device test matrix (`ux-review` skill) | 5 | M2-09…M2-15, M2-20 | O |
| M2-19 | Security review: CSP-safe rendering, no unsafe HTML, offline storage contents, dependency audit | 6 | M2-01…M2-17 | O |
| M2-18 | Milestone review; create skills `author-lesson`, `new-activity-template`, `ui-component`, `i18n-check`, `perf-budget`; plan M3 cards | 6 | all M2 | O |

## M3: API, accounts, sync, first deploy
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M3-01 | EF Core model + first migration (data-model doc) | 1 | M0-02 | S |
| M3-02 | Parent auth: register, login, refresh, logout | 2 | M3-01 | S |
| M3-03 | Child profiles + picture-PIN | 3 | M3-02 | S |
| M3-04 | Catalog endpoint (islands, levels, published lessons) | 2 | M3-01 | S |
| M3-05 | `/sync`: idempotent events, merge rules, cursor | 3 | M3-02 | O |
| M3-06 | OpenAPI → `packages/api-client` generation | 3 | M3-02, M3-04 | H |
| M3-07 | Kids app: parent login, profile picker, parent gate | 4 | M3-03, M3-06 | S |
| M3-08 | Kids app: background sync of the event queue | 4 | M3-05, M3-06 | S |
| M3-09 | Integration tests with Testcontainers Postgres, **including authorization tests** (a parent can't read another family's data) | 4 | M3-05 | S |
| M3-14 | Security hardening: security headers + CSP, CORS, rate limiting, refresh-token rotation | 4 | M3-02 | S |
| M3-10 | Accounts: Cloudflare, server (Oracle/Hetzner), R2 bucket | 1 | – | U |
| M3-11 | Deploy: Docker on VPS, Cloudflare Tunnel, Pages, R2, backups | 5 | M3-10, M3-09 | S |
| M3-13 | **Security review (major):** auth/session, access control per parent, rate limits, headers/CSP/CORS, Tunnel-only VPS, SSH keys, backups encrypted, secrets only in server `.env` + GitHub secrets | 6 | M3-01…M3-11 | O |
| M3-12 | Milestone review; create skills `api-feature`, `release`; plan M4 cards | 6 | all M3 | O |

## M4: CMS
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M4-01 | Staff auth + roles (admin/author/reviewer) | 1 | M3-02 | S |
| M4-02 | Lesson list + versions + statuses | 2 | M4-01 | S |
| M4-03 | Lesson editor: per-template forms, EN/VI fields, live schema validation | 3 | M4-02 | S |
| M4-04 | Media upload to R2 (images, human audio) | 2 | M4-01 | S |
| M4-05 | Voice catalog management | 2 | M4-01 | H |
| M4-06 | AI draft: LLM → schema-validated lesson JSON | 4 | M4-03 | O |
| M4-07 | Review flow + preview in the real player | 4 | M4-03 | S |
| M4-08 | TTS job: generate missing audio → Opus → R2 | 3 | M4-05 | S |
| M4-09 | Pack builder + publish (version bump, immutable paths) | 5 | M4-07, M4-08 | S |
| M4-11 | **Security review (major):** staff roles, upload validation/re-encoding, R2 permissions, LLM output handling, no child data to AI | 6 | M4-01…M4-09 | O |
| M4-10 | Milestone review + plan M5 cards | 7 | all M4 incl. M4-11 | O |

## M5: Content
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M5-01 | Curriculum tag codes from the official GDPT 2018 + Cambridge Starters documents | 1 | – | S |
| M5-02 | Lesson outlines: Language L1 (10) and Math L1 (10) | 2 | M5-01 | O |
| M5-03 | Author lessons in batches of 3–4 (parallel, `author-lesson` skill) | 3 | M5-02, M4-09 | S |
| M5-04 | Lesson art (`brand-art` skill) | 3 | M5-02 | U |
| M5-05 | Human review of VI text + child-facing EN | 4 | M5-03 | U |
| M5-06 | Publish all, smoke-test every lesson | 5 | M5-05 | S |
| M5-07 | Security review (content: no external links/PII in lessons, media metadata) | 6 | M5-06 | O |

## M6: Parent area + polish
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M6-01 | Parent dashboard (time, lessons, skills by curriculum) | 1 | M3-08 | S |
| M6-02 | Rewards page | 1 | M2-14 | S |
| M6-03 | Settings: language, voice/accent, **daily time limit**, data export/delete | 1 | M3-07 | S |
| M6-04 | Privacy policy + consent text (EN/VI), Decree 13 checklist | 1 | – | O |
| M6-05 | Accessibility (WCAG 2.2 AA) + UX audit on real devices (iPhone, Android, iPad, desktop) + fixes | 2 | M6-01…M6-03 | S |
| M6-06 | Low-end device + 3G performance pass | 2 | M6-01…M6-03 | S |
| M6-07 | Static landing page for parents | 1 | M1-02 | H |
| M6-08 | **Security review (pre-launch):** full ASVS L1 pass, data export/delete, privacy, dependency + secret scans, backup restore test | 3 | M6-01…M6-07 | O |

## M7: Pilot
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M7-01 | Pilot plan, observation guide, parent feedback form | 1 | – | O |
| M7-02 | First-party anonymous usage metrics | 1 | M3-11 | S |
| M7-03 | Run sessions with 5–10 families | 2 | M7-01 | U |
| M7-04 | Triage findings into fix cards and execute | 3 | M7-03 | O |
| M7-05 | Security review (post-pilot) + incident-response checklist | 4 | M7-04 | O |
