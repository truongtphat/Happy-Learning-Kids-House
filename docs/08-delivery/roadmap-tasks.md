---
category: delivery
title: "Roadmap task breakdown (M0–M17)"
status: living
updated: 2026-12-24
related:
  - 01-product/mvp-scope-and-roadmap.md
  - 08-delivery/execution-model.md
  - 08-delivery/status.md
---

# Roadmap task breakdown

Milestone goals: [MVP scope & roadmap](../01-product/mvp-scope-and-roadmap.md). Process: [execution model](execution-model.md).
**Every milestone ends with a Security review task (before the milestone review), using the `security-review` skill; critical/high findings block closing.** See [security](../05-policies/security.md).
**Detailed cards** exist for the current milestone. Later rows are planned and become cards when their milestone starts.
`W` = wave (tasks in the same wave run in parallel). Model: `H` = Haiku sub-agent · `M` = main agent (Opus: reviews, diagnosis) · `U` = user.
**Tests run per feature:** when a milestone's cards are written, its tasks are grouped into features and each feature gets one Haiku **test gate** card that runs all of that feature's tests after its build cards are done (see [execution model](execution-model.md)). Rows below list build work; gates are added at card-writing time.

## M0: Foundations (Haiku-ready cards ✅)

| ID | Task | Feature | Type | W | Depends on | Model | Card |
|---|---|---|---|---|---|---|---|
| M0-01 | Repo tooling: pnpm workspace, TS/ESLint/Prettier, editorconfig, gitattributes, gitignore | FA | build | 1 | – | H | [card](tasks/m0/m0-01-repo-tooling.md) |
| M0-02 | .NET API skeleton: solution, `/health`, analyzers, xUnit | FA | build | 1 | – | H | [card](tasks/m0/m0-02-api-skeleton.md) |
| M0-05 | Local infra: Dockerfile, docker-compose (Postgres + API), `.env.example` | FA | build | 2 | M0-02 | H | [card](tasks/m0/m0-05-local-infra.md) |
| **M0-TA** | **Feature A tests:** workspace, API, Docker stack | FA | test | 3 | M0-01, M0-02, M0-05 | H | [card](tasks/m0/m0-ta-workspace-api-tests.md) |
| M0-03 | `packages/lesson-schema` v1: Zod schemas, validator, JSON Schema | FB | build | 2 | M0-01 | H | [card](tasks/m0/m0-03-lesson-schema.md) |
| M0-04 | `packages/ui`: calm palette tokens, child-sized `Button` | FB | build | 2 | M0-01 | H | [card](tasks/m0/m0-04-ui-tokens.md) |
| M0-08 | Seed lesson + validate command | FB | build | 3 | M0-03 | H | [card](tasks/m0/m0-08-seed-lesson.md) |
| **M0-TB** | **Feature B tests:** schema, UI package, seed | FB | test | 4 | M0-03, M0-04, M0-08 | H | [card](tasks/m0/m0-tb-shared-packages-tests.md) |
| M0-06 | `apps/kids` shell: Vite, PWA, i18n EN/VI, router, responsive base, size budget | FC | build | 3 | M0-01, M0-04 | H | [card](tasks/m0/m0-06-kids-app-shell.md) |
| M0-07 | `apps/admin` shell: Vite, i18n, router (no PWA) | FC | build | 3 | M0-01, M0-04 | H | [card](tasks/m0/m0-07-admin-app-shell.md) |
| **M0-TC** | **Feature C tests:** app shells | FC | test | 4 | M0-06, M0-07 | H | [card](tasks/m0/m0-tc-app-shells-tests.md) |
| M0-09 | CI: web, api, docs, security jobs; CodeQL; Dependabot | FD | build | 4 | M0-02…M0-08 | H | [card](tasks/m0/m0-09-ci-pipeline.md) |
| M0-10 | Git hooks: format, lint, docs check, **secret scan** | FD | build | 4 | M0-01, M0-02 | H | [card](tasks/m0/m0-10-git-hooks.md) |
| **M0-TD** | **Feature D tests:** CI commands locally, hook behavior | FD | test | 5 | M0-09, M0-10, M0-TA…M0-TC | H | [card](tasks/m0/m0-td-quality-automation-tests.md) |
| M0-12 | **Security review** | – | review | 6 | all gates | M | [card](tasks/m0/m0-12-security-review.md) |
| M0-11 | Milestone review: CI green, visual UX check, skills review, plan M1 cards, PR | – | review | 7 | all gates, M0-12 | M | [card](tasks/m0/m0-11-milestone-review.md) |

## M1: Visual identity (Haiku-ready cards ✅)
| ID | Task | Feature | Type | W | Depends on | Model | Card |
|---|---|---|---|---|---|---|---|
| M1-01 | Nunu character sheet v2 (fixes from v1) with the `brand-art` skill | ART | art | 1 | – | U | [card](tasks/m1/m1-01-nunu-v2.md) |
| M1-02 | Logo + app icon (PWA icon sizes) | ART | art | 1 | – | U | [card](tasks/m1/m1-02-logo-app-icon.md) |
| M1-03 | World map + 5 island landmark illustrations | ART | art | 2 | M1-01 | U | [card](tasks/m1/m1-03-world-map-islands.md) |
| M1-04 | Palette contrast check: WCAG tests over `theme.css` + `contrast` command for `ux-review` | FA | build | 1 | – | H | [card](tasks/m1/m1-04-contrast-check.md) |
| M1-05 | Image pipeline: source PNG → AVIF/WebP sizes + blur placeholders, metadata stripped | FA | build | 1 | – | H | [card](tasks/m1/m1-05-image-pipeline.md) |
| **M1-TA** | **Feature A tests:** contrast check, image pipeline | FA | test | 2 | M1-04, M1-05 | H | [card](tasks/m1/m1-ta-design-tooling-tests.md) |
| M1-09 | UI layout components: `ScreenFrame`, `TopBar`, `ChoiceTile`, `IslandCard` | FB | build | 1 | – | H | [card](tasks/m1/m1-09-ui-layout-components.md) |
| M1-06 | Clickable low-fi prototype screens (Welcome → Map → Island → Lesson) with placeholder art, phone/iPad/desktop | FB | build | 2 | M1-04, M1-09 | H | [card](tasks/m1/m1-06-prototype-screens.md) |
| **M1-TB** | **Feature B tests:** layout components, prototype screens | FB | test | 3 | M1-09, M1-06 | H | [card](tasks/m1/m1-tb-screens-tests.md) |
| M1-08 | **Security review** (light: deps, no secrets, image metadata stripped) | – | review | 4 | M1-TA, M1-TB | M | [card](tasks/m1/m1-08-security-review.md) |
| M1-07 | Milestone review: visual `ux-review` at 4 widths, art in, plan M2 cards | – | review | 5 | M1-01…03, M1-08 | M | [card](tasks/m1/m1-07-milestone-review.md) |

## M2: Kids player (offline, no backend) (Haiku-ready cards ✅)
| ID | Task | Feature | Type | W | Depends on | Model | Card |
|---|---|---|---|---|---|---|---|
| M2-01 | Lesson schema: all 5 activity types | FA | build | 1 | – | H | [card](tasks/m2/m2-01-lesson-schema-activities.md) |
| M2-02 | Pure logic: scoring, voice resolver, text helpers | FA | build | 1 | – | H | [card](tasks/m2/m2-02-pure-logic.md) |
| M2-05 | Local progress store (Dexie) + event queue | FB | build | 1 | – | H | [card](tasks/m2/m2-05-progress-store.md) |
| M2-14 | Rewards: lesson completion view and celebration | FC | build | 1 | – | H | [card](tasks/m2/m2-14-completion-view.md) |
| M2-20 | Eye health: gentle 15-minute break reminder | FC | build | 1 | – | H | [card](tasks/m2/m2-20-break-reminder.md) |
| M2-23 | World map and island art in the app | FB | build | 1 | – | H | [card](tasks/m2/m2-23-art-in-app.md) |
| M2-04 | Audio player hook with text fallback | FB | build | 2 | M2-02 | H | [card](tasks/m2/m2-04-audio-hook.md) |
| M2-08 | Lesson player core: template contract and session state | FC | build | 2 | M2-01, M2-02 | H | [card](tasks/m2/m2-08-player-core.md) |
| M2-22 | Pack manifest, catalog and voice schemas | FA | build | 2 | M2-01 | H | [card](tasks/m2/m2-22-manifest-catalog-schemas.md) |
| M2-28 | Activity building blocks: item picture and choice grid | FC | build | 2 | M2-01, M2-02 | H | [card](tasks/m2/m2-28-activity-building-blocks.md) |
| M2-03 | Pack loader: Cache Storage, validation, prefetch | FB | build | 3 | M2-22 | H | [card](tasks/m2/m2-03-pack-loader.md) |
| M2-09 | Activity: listen-and-pick | FC | build | 3 | M2-08, M2-28 | H | [card](tasks/m2/m2-09-activity-listen-and-pick.md) |
| M2-10 | Activity: tap-choice | FC | build | 3 | M2-08, M2-28 | H | [card](tasks/m2/m2-10-activity-tap-choice.md) |
| M2-11 | Activity: drag-match (touch, mouse and keyboard) | FC | build | 3 | M2-08, M2-28 | H | [card](tasks/m2/m2-11-activity-drag-match.md) |
| M2-12 | Activity: count-objects | FC | build | 3 | M2-08, M2-28 | H | [card](tasks/m2/m2-12-activity-count-objects.md) |
| M2-13 | Activity: sequence | FC | build | 3 | M2-08, M2-28 | H | [card](tasks/m2/m2-13-activity-sequence.md) |
| M2-15 | Seed packs: 3 Language + 3 Math lessons, EN/VI | FA | build | 3 | M2-22 | H | [card](tasks/m2/m2-15-seed-packs.md) |
| M2-25 | Catalog queries and pack file selection | FA | build | 3 | M2-22 | H | [card](tasks/m2/m2-25-catalog-queries.md) |
| M2-06 | World map screen: catalog, art and progress stars | FD | build | 4 | M2-03, M2-05, M2-23, M2-25 | H | [card](tasks/m2/m2-06-world-map-screen.md) |
| M2-24 | Lesson player screen: activity flow, feedback, completion | FC | build | 4 | M2-03, M2-04, M2-05, M2-08, M2-09, M2-10, M2-11, M2-12, M2-13, M2-14, M2-25 | H | [card](tasks/m2/m2-24-lesson-player-screen.md) |
| M2-27 | build-packs: seed content to player packs | FA | build | 4 | M2-15 | H | [card](tasks/m2/m2-27-build-packs.md) |
| M2-TB | Feature B tests: offline data layer and art | FB | test | 4 | M2-03, M2-04, M2-05, M2-23 | H | [card](tasks/m2/m2-tb-offline-data-tests.md) |
| M2-07 | Island screen: level path, you are here, prefetch | FD | build | 5 | M2-06, M2-24 | H | [card](tasks/m2/m2-07-island-screen.md) |
| M2-TA | Feature A tests: content model and packs | FA | test | 5 | M2-01, M2-02, M2-15, M2-22, M2-25, M2-27 | H | [card](tasks/m2/m2-ta-content-model-tests.md) |
| M2-TC | Feature C tests: lesson player, templates, rewards, break reminder | FC | test | 5 | M2-08, M2-09, M2-10, M2-11, M2-12, M2-13, M2-14, M2-20, M2-24, M2-28 | H | [card](tasks/m2/m2-tc-lesson-player-tests.md) |
| M2-16 | E2E: lesson journey, offline, progress, EN/VI on phone, iPad and desktop | FE | build | 6 | M2-07, M2-15, M2-20, M2-24, M2-27 | H | [card](tasks/m2/m2-16-e2e-journeys.md) |
| M2-TD | Feature D tests: world map and island screens | FD | test | 6 | M2-06, M2-07 | H | [card](tasks/m2/m2-td-map-island-tests.md) |
| M2-17 | Performance budget on the 3G profile | FE | build | 7 | M2-16 | H | [card](tasks/m2/m2-17-perf-budget.md) |
| M2-TE | Feature E tests: E2E journeys, performance, full check | FE | test | 8 | M2-16, M2-17 | H | [card](tasks/m2/m2-te-e2e-perf-tests.md) |
| M2-21 | UX review of all child screens | REVIEW | review | 9 | M2-TE | M | [card](tasks/m2/m2-21-ux-review.md) |
| M2-19 | Security review | REVIEW | review | 10 | M2-21 | M | [card](tasks/m2/m2-19-security-review.md) |
| M2-18 | Milestone review | REVIEW | review | 11 | M2-19 | M | [card](tasks/m2/m2-18-milestone-review.md) |

Features: **FA** content model and packs · **FB** offline data layer and art · **FC** lesson player · **FD** map and island · **FE** E2E and performance. IDs M2-22…M2-28 were added when the cards were written (2026-12-17); M2-26 is unused.

## M3: API, accounts, sync, first deploy
| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M3-01 | EF Core model + first migration (data-model doc) | 1 | M0-02 | H | [card](tasks/m3/m3-01-ef-model.md) |
| M3-02 | Parent auth: register, login, refresh, logout | 2 | M3-01 | H | [card](tasks/m3/m3-02-parent-auth.md) |
| M3-03 | Child profiles + picture-PIN | 3 | M3-02 | H | [card](tasks/m3/m3-03-child-profiles.md) |
| M3-04 | Catalog endpoint (islands, levels, published lessons) | 2 | M3-01 | H | [card](tasks/m3/m3-04-catalog-endpoint.md) |
| M3-05 | `/sync`: idempotent events, merge rules, cursor (card includes the full algorithm + edge cases, written by the main agent) | 3 | M3-03 | H | [card](tasks/m3/m3-05-sync.md) |
| M3-06 | OpenAPI → `packages/api-client` generation | 4 | M3-TB | H | [card](tasks/m3/m3-06-api-client.md) |
| M3-07 | Kids app: parent area (gate, login, children, picture-PIN) and profile picker | 4 | M3-TB, M3-06 | H | [card](tasks/m3/m3-07-parent-area.md) |
| M3-08 | Kids app: background sync of the event queue | 4 | M3-07 | H | [card](tasks/m3/m3-08-client-sync.md) |
| M3-09 | Integration tests with Testcontainers Postgres, **including authorization tests** (a parent can't read another family's data) | 4 | M3-TB | H | [card](tasks/m3/m3-09-integration-tests.md) |
| M3-14 | Security hardening: security headers + CSP, CORS, rate limiting, forwarded headers, auth follow-ups (rotation already done in M3-02) | 3 | M3-05 | H | [card](tasks/m3/m3-14-api-hardening.md) |
| M3-TA | Feature A tests: data model, catalog and auth | 3 | M3-01, M3-02, M3-04 | H | [card](tasks/m3/m3-ta-data-auth-tests.md) |
| M3-TB | Feature B tests: profiles, sync and hardening | 3 | M3-03, M3-05, M3-14 | H | [card](tasks/m3/m3-tb-profiles-sync-hardening-tests.md) |
| M3-TC | Feature C tests: kids wiring and integration (needs Docker) | 4 | M3-07, M3-08, M3-09 | H | [card](tasks/m3/m3-tc-kids-wiring-integration-tests.md) |
| M3-10 | Accounts: Cloudflare, server (Oracle/Hetzner), R2 bucket | 1 | – | U | [card](tasks/m3/m3-10-accounts.md) |
| M3-11 | Deploy: Docker on VPS, Cloudflare Tunnel, Pages, R2, backups | 5 | M3-10, M3-09 | H | |
| M3-13 | **Security review (major):** auth/session, access control per parent, rate limits, headers/CSP/CORS, Tunnel-only VPS, SSH keys, backups encrypted, secrets only in server `.env` + GitHub secrets | 6 | M3-01…M3-11 | M | [card](tasks/m3/m3-13-security-review.md) |
| M3-12 | Milestone review; create skills `api-feature`, `release`; plan M4 cards | 6 | all M3 | M | |

Features: **FA** data, catalog and auth (M3-01, M3-02, M3-04, gate M3-TA) · later features (profiles and sync, client generation, kids-app wiring, hardening, deploy) are carded at the start of their wave, because their exact files depend on the code the first two waves create. Cards written 2026-12-17: M3-01, M3-02, M3-04, M3-10, M3-TA, then M3-03, M3-05, M3-14, M3-TB, M3-06. **FB** profiles, sync and hardening (M3-03, M3-05, M3-14 run in sequence because all edit `Program.cs`; gate M3-TB) · **FC** client generation (M3-06). **FC** kids wiring and integration (M3-07 → M3-08 in sequence because both edit `progress-store.ts`; M3-09 in parallel; gate M3-TC). M3-11 is carded after M3-10.

## M4: CMS
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M4-01 | Staff auth + roles (admin/author/reviewer) | 1 | M3-02 | H | [card](tasks/m4/m4-01-staff-auth.md) |
| M4-02 | Lesson list + versions + statuses | 2 | M4-01 | H | [card](tasks/m4/m4-02-lesson-versions.md) |
| M4-TB | Feature B tests: lessons, voices and media API | 3 | M4-02, M4-04, M4-05 | H | [card](tasks/m4/m4-tb-lessons-voices-media-tests.md) |
| M4-12 | Admin shell: staff sign-in, session, layout | 3 | M4-01 | H | [card](tasks/m4/m4-12-admin-shell.md) |
| M4-13 | Admin lesson list and version workflow | 4 | M4-12, M4-02 | H | [card](tasks/m4/m4-13-admin-lessons.md) |
| M4-14 | Admin voices and media library screens | 5 | M4-13, M4-04, M4-05 | H | [card](tasks/m4/m4-14-admin-voices-media.md) |
| M4-TC | Feature C tests: admin shell and screens | 6 | M4-12, M4-13, M4-14 | H | [card](tasks/m4/m4-tc-admin-screens-tests.md) |
| M4-03 | Lesson editor: per-template forms, EN/VI fields, live schema validation | 3 | M4-02 | H | [card](tasks/m4/m4-03-lesson-editor-core.md) |
| M4-15 | Editor forms: tap-choice, listen-and-pick, count-objects | 7 | M4-03 | H | [card](tasks/m4/m4-15-editor-choice-forms.md) |
| M4-16 | Editor forms: drag-match and sequence | 8 | M4-15 | H | [card](tasks/m4/m4-16-editor-pair-sequence-forms.md) |
| M4-TD | Feature D tests: lesson editor | 9 | M4-03, M4-15, M4-16 | H | [card](tasks/m4/m4-td-editor-tests.md) |
| M4-04 | Media upload to R2 (images, human audio) | 2 | M4-01 | H | [card](tasks/m4/m4-04-media-upload.md) |
| M4-05 | Voice catalog management | 2 | M4-01 | H | [card](tasks/m4/m4-05-voice-catalog.md) |
| M4-06 | AI draft: LLM → schema-validated lesson JSON (card includes prompt + validation flow, written by the main agent) | 4 | M4-03 | H | [card](tasks/m4/m4-06-ai-draft.md) |
| M4-07 | Review flow + preview in the real player | 4 | M4-03 | H | [card](tasks/m4/m4-07-preview.md) |
| M4-08 | TTS job: generate missing audio → Opus → R2 | 3 | M4-05 | H | [card](tasks/m4/m4-08-tts-generation.md) |
| M4-09 | Pack builder + publish (version bump, immutable paths) | 5 | M4-07, M4-08 | H | [card](tasks/m4/m4-09-pack-builder.md) |
| M4-TE | Feature F tests: AI draft, preview, pack publish | 10 | M4-06, M4-07, M4-09 | H | [card](tasks/m4/m4-te-publish-flow-tests.md) |
| M4-11 | **Security review (major):** staff roles, upload validation/re-encoding, R2 permissions, LLM output handling, no child data to AI | 6 | M4-01…M4-09 | M | [card](tasks/m4/m4-11-security-review.md) |
| M4-10 | Milestone review + plan M5 cards | 7 | all M4 incl. M4-11 | M | [card](tasks/m4/m4-10-milestone-review.md) |

## M5: Content
Scope: [lesson outline](../03-content/mvp-lesson-outline.md). The 26 seed lessons are polished, pictured and reviewed; 20 are the launch set.

| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M5-01 | Curriculum tag codes from the official GDPT 2018 + Cambridge Starters documents | 1 | – | H | [card](tasks/m5/m5-01-curriculum-codes.md) |
| M5-02 | Lesson outline for Language and Math (launch set, content rules, art plan) | 2 | M5-01 | M | [card](tasks/m5/m5-02-lesson-outline.md) |
| M5-08 | Admin image picker for activity forms | 2 | – | H | [card](tasks/m5/m5-08-image-picker.md) |
| M5-09 | Art checklist script and art-slug helper | 2 | – | H | [card](tasks/m5/m5-09-art-needs-script.md) |
| M5-10 | Polish Language lessons: letters and sounds | 3 | M5-02 | H | [card](tasks/m5/m5-10-author-letters-sounds.md) |
| M5-11 | Polish Language lessons: first words | 3 | M5-02 | H | [card](tasks/m5/m5-11-author-first-words.md) |
| M5-12 | Polish Math lessons: counting and comparing | 3 | M5-02 | H | [card](tasks/m5/m5-12-author-counting-comparing.md) |
| M5-13 | Polish Math lessons: adding and taking away | 3 | M5-02 | H | [card](tasks/m5/m5-13-author-adding-taking-away.md) |
| M5-14 | Apply finished art to lessons (script) | 3 | M5-09 | H | [card](tasks/m5/m5-14-apply-art-script.md) |
| M5-TA | Gate B: image picker and art tooling | 4 | M5-08, M5-09, M5-14 | H | [card](tasks/m5/m5-ta-tooling-tests.md) |
| M5-TB | Gate C: polished lessons | 4 | M5-10…M5-13 | H | [card](tasks/m5/m5-tb-content-tests.md) |
| M5-15 | E2E: play every lesson to the end | 4 | M5-TB | H | [card](tasks/m5/m5-15-play-every-lesson-e2e.md) |
| M5-04 | Lesson art (you, `brand-art` skill) | 5 | M5-09, M5-TB | U | [card](tasks/m5/m5-04-lesson-art.md) |
| M5-05 | Human review of VI text + child-facing EN, verify GDPT codes | 5 | M5-TB | U | [card](tasks/m5/m5-05-human-review.md) |
| M5-06 | Build packs and smoke-test every lesson (gate) | 6 | M5-04, M5-05, M5-14, M5-15 | H | [card](tasks/m5/m5-06-publish-and-smoke.md) |
| M5-07 | Security review (content: no links/PII, art metadata) | 7 | M5-06 | M | [card](tasks/m5/m5-07-security-review.md) |
| M5-16 | Milestone review, merge, plan M6 | 8 | M5-07 | M | [card](tasks/m5/m5-16-milestone-review.md) |

Going live (import into the API, R2) waits for the deploy (M3-10, M3-11).

## M6: Parent area + polish
Scope: [M6 parent area spec](../01-product/m6-parent-area-spec.md). All cards are written: waves 1–3 (API, landing page) and waves 4–8 (kids app). M6-04 (privacy text) and M6-14 (sticker art) have no card.

| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M6-09 | Daily play seconds in `/sync` (`child_play_day`) | 1 | – | H | [card](tasks/m6/m6-09-play-days-api.md) |
| M6-07 | Static parent landing page (`apps/landing`, EN/VI, no script) | 1 | – | H | [card](tasks/m6/m6-07-landing-page.md) |
| M6-04 | Privacy notice + consent text (EN/VI), legal checklist | 1 | – | M | [doc](../05-policies/privacy-notice.md) (draft written; needs review) |
| M6-10 | Reward catalog (4 stickers) and milestone rules in sync | 2 | M6-09 | H | [card](tasks/m6/m6-10-rewards-api.md) |
| M6-11 | `GET /children/{id}/summary` for the dashboard | 2 | M6-09 | H | [card](tasks/m6/m6-11-summary-api.md) |
| M6-12 | Account export and delete (`/account/export`, `DELETE /account`) | 2 | M6-09 | H | [card](tasks/m6/m6-12-export-delete-api.md) |
| M6-TA | Gate A: API tests, regenerate `api-client` | 3 | M6-09…M6-12 | H | [card](tasks/m6/m6-ta-api-tests.md) |
| M6-13 | Kids: count daily play seconds and send them with sync | 4 | M6-TA | H | [card](tasks/m6/m6-13-daily-play-sync.md) |
| M6-18 | Share the parent API call helper (`call-api.ts`) | 4 | M6-TA | H | [card](tasks/m6/m6-18-call-api-helper.md) |
| M6-16 | Kids: daily time limit and the see-you-tomorrow screen | 5 | M6-13 | H | [card](tasks/m6/m6-16-time-limit.md) |
| M6-01 | Parent dashboard (play time, lessons, skills by curriculum) | 5 | M6-18 | H | [card](tasks/m6/m6-01-parent-dashboard.md) |
| M6-02 | Rewards page (stickers, stars) | 5 | M6-13 | H | [card](tasks/m6/m6-02-rewards-page.md) |
| M6-03 | Settings: language, daily time limit, export/delete (voice/accent later) | 6 | M6-16, M6-18 | H | [card](tasks/m6/m6-03-settings.md) |
| M6-17 | Parent area tabs (children, progress, settings) | 7 | M6-01, M6-03 | H | [card](tasks/m6/m6-17-parent-tabs.md) |
| M6-14 | **Dropped 2026-12-22:** the stickers use Nunu poses (M9). Sticker art, 4 original pictures | 5 | M6-10 | U |
| M6-TB | Gate B: kids parent area, i18n, size budget, e2e | 8 | M6-13…M6-18 | H | [card](tasks/m6/m6-tb-kids-parent-area-tests.md) |
| M6-05 | **Automated part done 2026-12-21** (axe e2e on 7 screens + parent tabs, 3 viewports, EN/VI, all clean; fixes made). Real-device pass is yours. Accessibility (WCAG 2.2 AA) + UX audit on real devices (iPhone, Android, iPad, desktop) + fixes | 9 | M6-TB | H |
| M6-06 | **Automated part done** (3G first load ≤ 3 s e2e green, kids JS 126 kB of 150 kB). Real low-end device pass is yours. Low-end device + 3G performance pass | 9 | M6-TB | H |
| M6-08 | **Code-level review done 2026-12-21** ([log](../05-policies/security.md#security-review-log)); backup restore test and deployed-site checks wait for M3-11. **Security review (pre-launch):** full ASVS L1 pass, data export/delete, privacy, dependency + secret scans, backup restore test | 10 | M6-05, M6-06, M6-07, M6-04 | M |
| M6-15 | Milestone review, README pass, merge, plan M7 | 11 | M6-08 | M |

## M7: Pilot
| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M7-01 | Pilot plan, observation guide, parent feedback form (plan approved 2026-12-21; the Vietnamese form awaits your review) | 1 | – | M | [card](tasks/m7/m7-01-pilot-plan.md) |
| M7-02 | First-party anonymous usage metrics | 1 | – | M | [card](tasks/m7/m7-02-usage-metrics.md) |
| M7-06 | Close the gaps between the privacy notice and the app | 1 | – | M | [card](tasks/m7/m7-06-privacy-notice-gaps.md) |
| M7-07 | API: access passes ([spec](../01-product/child-access-spec.md)) | 2 | M7-06 | H | [card](tasks/m7/m7-07-access-pass-api.md) |
| M7-08 | API: device links, link codes and the limited device credential | 3 | M7-07 | H | [card](tasks/m7/m7-08-device-links-api.md) |
| M7-09 | API: sync from a linked device, offline renewals | 4 | M7-08 | H | [card](tasks/m7/m7-09-device-sync-api.md) |
| M7-TA | Gate: child access API | 5 | M7-07…M7-09 | H | [card](tasks/m7/m7-ta-access-api-tests.md) |
| M7-10 | Kids: demo lessons without an account; remove "play without a profile" | 6 | M7-TA | H | [card](tasks/m7/m7-10-demo-lessons.md) |
| M7-11 | Kids: pass check, "waiting for your grown-up" screen, renewing | 6 | M7-TA | H | [card](tasks/m7/m7-11-pass-check-and-renewing.md) |
| M7-12 | Kids: "Open for my child" (QR and typed code), linked devices list | 7 | M7-11 | H | [card](tasks/m7/m7-12-open-for-my-child.md) |
| M7-13 | Kids: grown-up PIN | 7 | M7-11 | H | [card](tasks/m7/m7-13-grown-up-pin.md) |
| M7-TB | Gate: child access in the kids app, i18n, size budget, e2e | 8 | M7-10…M7-13 | H | [card](tasks/m7/m7-tb-kids-access-tests.md) |
| M7-14 | Security review of child access; update the privacy notice and the Vietnamese review sheet | 9 | M7-TB | M | [card](tasks/m7/m7-14-access-security-review.md) |
| M7-15 | The daily time limit follows the child to every device | 9 | M7-14 | M | [card](tasks/m7/m7-15-shared-time-limit.md) |
| M7-16 | Fair sign-in limit; the day starts at local midnight | 9 | M7-15 | M | [card](tasks/m7/m7-16-sign-in-limit-and-local-day.md) |
| M7-03 | Run sessions with 5–10 families | 10 | M7-01, M7-14 | U |
| M7-04 | Triage findings into fix cards and execute | 11 | M7-03 | M |
| M7-05 | Security review (post-pilot) + incident-response checklist | 12 | M7-04 | M |

## M8: Redesign: shared pieces and the lesson
Scope and look: [redesign plan](../02-brand/redesign-plan.md). All cards are written; building started 2026-12-22. M8-05, M8-06 and M8-07 own separate folders and can run at the same time.

| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M8-01 | Nunu pictures in the app | 1 | – | M | [card](tasks/m8/m8-01-nunu-pictures.md) |
| M8-02 | SVG icons instead of emoji and text signs | 1 | – | M | [card](tasks/m8/m8-02-icon-set.md) |
| M8-03 | Speech bubble, bottom bar, steps and answer tile | 2 | M8-01, M8-02 | M | [card](tasks/m8/m8-03-lesson-building-blocks.md) |
| M8-04 | New lesson screen with bottom feedback | 3 | M8-03 | M | [card](tasks/m8/m8-04-lesson-screen.md) |
| M8-05 | Choice, listening and counting activities | 4 | M8-04 | M | [card](tasks/m8/m8-05-choice-and-counting.md) |
| M8-06 | Matching and ordering activities | 4 | M8-04 | M | [card](tasks/m8/m8-06-matching-and-ordering.md) |
| M8-07 | Lesson end with "Next lesson" | 4 | M8-04 | M | [card](tasks/m8/m8-07-lesson-end.md) |
| M8-TA | Gate: the new lesson | 5 | M8-05, M8-06, M8-07 | M | [card](tasks/m8/m8-ta-lesson-tests.md) |
| M8-08 | Security review | 6 | M8-TA | M | [card](tasks/m8/m8-08-security-review.md) |
| M8-09 | Milestone review, then plan M9 | 7 | M8-08 | M | [card](tasks/m8/m8-09-milestone-review.md) |

## M9: Redesign: kids world and parent area
All cards are written and approved by the user (2026-12-22); building starts after M8-09. M9-02, M9-05 and M9-06 own separate folders and can run at the same time, and so can M9-03 and M9-04.

| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M9-01 | Welcome: text first, art after it (3 s on 3G) | 1 | M8-09 | M | [card](tasks/m9/m9-01-welcome.md) |
| M9-02 | World map with islands to tap, swipe on phones, next-lesson bar | 2 | M9-01 | M | [card](tasks/m9/m9-02-world-map.md) |
| M9-03 | Island path with stones | 3 | M9-02 | M | [card](tasks/m9/m9-03-island-path.md) |
| M9-04 | Sticker album with Nunu poses; a new sticker is shown at the lesson end | 3 | M9-02 | M | [card](tasks/m9/m9-04-stickers.md) |
| M9-05 | Parent area: sign-up, children, progress, settings | 2 | M9-01 | M | [card](tasks/m9/m9-05-parent-area.md) |
| M9-06 | Access, break and time-up screens | 2 | M9-01 | M | [card](tasks/m9/m9-06-access-break-time-up.md) |
| M9-TA | Gate: kids world and parent area | 4 | M9-03…M9-06 | M | [card](tasks/m9/m9-ta-kids-world-tests.md) |
| M9-07 | Security review | 5 | M9-TA | M | [card](tasks/m9/m9-07-security-review.md) |
| M9-08 | Milestone review, then plan M10 | 6 | M9-07 | M | [card](tasks/m9/m9-08-milestone-review.md) |

## M10: Redesign: Studio
Approved and built 2026-12-23. The editor may show the kids app's `/preview` page, for the Studio's address only ([choice 5](../02-brand/redesign-plan.md#4-rule-changes)). M10-06 and M10-07 were added while planning: the API could not send stored pictures back, and the live preview needs its own security work. Out of scope: AI drafts and speech with a real provider, R2 storage, new activity types.

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M10-01 | API: names and author in the staff lesson list | 1 | M9-08 | M | [card](tasks/m10/m10-01-lesson-list-api.md) |
| M10-02 | Studio frame, small components and all new texts | 1 | M9-08 | M | [card](tasks/m10/m10-02-studio-frame.md) |
| M10-03 | Home and lesson list | 2 | M10-01, M10-02 | M | [card](tasks/m10/m10-03-home-and-lessons.md) |
| M10-06 | API: pictures have names and can be read | 2 | M10-01 | M | [card](tasks/m10/m10-06-media-files-api.md) |
| M10-04 | Editor: one activity at a time | 3 | M10-03 | M | [card](tasks/m10/m10-04-editor.md) |
| M10-05 | Media library and voices | 3 | M10-02, M10-06 | M | [card](tasks/m10/m10-05-media-and-voices.md) |
| M10-07 | Live preview inside the editor | 4 | M10-04, M10-05 | M | [card](tasks/m10/m10-07-live-preview.md) |
| M10-TA | Gate: Studio | 5 | M10-03…M10-07 | M | [card](tasks/m10/m10-ta-studio-tests.md) |
| M10-08 | Security review | 6 | M10-TA | M | [card](tasks/m10/m10-08-security-review.md) |
| M10-09 | Milestone review: redesign finished | 7 | M10-08 | M | [card](tasks/m10/m10-09-milestone-review.md) |

## M11: Grade 1 content
Approved 2026-12-23. 57 lessons for the 2026–2027 school year ([outline](../03-content/grade-1-outline.md)); one pull request per subject. Out of scope: voices, new art, a sixth island, new activity types.

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M11-01 | Math: 21 lessons and drawn pictures | 1 | M10-09 | M | [card](tasks/m11/m11-01-math.md) |
| M11-02 | Tiếng Việt: second path on Language Island, 24 lessons | 2 | M11-01 | M | [card](tasks/m11/m11-02-tieng-viet.md) |
| M11-03 | English: 12 lessons | 3 | M11-02 | M | [card](tasks/m11/m11-03-english.md) |
| M11-TA | Gate: grade 1 content | 4 | M11-01…M11-03 | M | [card](tasks/m11/m11-ta-grade1-tests.md) |
| M11-04 | Security review | 5 | M11-TA | M | [card](tasks/m11/m11-04-security-review.md) |
| M11-05 | Milestone review | 6 | M11-04 | M | [card](tasks/m11/m11-05-milestone-review.md) |

## M12: My paths and adult supervision
Approved 2026-12-23, **on hold until the user says to start** ([plan](m12-plan.md)). Out of scope: making lessons, AI, teachers, sharing.

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M12-00 | Approve the plan and the new texts | 1 | – | U | [card](tasks/m12/m12-00-approve-plan.md) |
| M12-01 | API: play time per device and days played offline | 2 | M12-00 | M | [card](tasks/m12/m12-01-play-time-api.md) |
| M12-02 | API: learning paths | 3 | M12-01 | M | [card](tasks/m12/m12-02-paths-api.md) |
| M12-TA | Gate: play time and paths API | 4 | M12-01, M12-02 | M | [card](tasks/m12/m12-ta-api-tests.md) |
| M12-03 | Kids refactor: one path screen for islands and paths | 2 | M12-00 | M | [card](tasks/m12/m12-03-shared-path-screen.md) |
| M12-04 | Kids: time per device, offline days, all new texts | 5 | M12-TA | M | [card](tasks/m12/m12-04-play-time-app.md) |
| M12-05 | Kids: My path on the map, its screen and lessons | 6 | M12-03, M12-04 | M | [card](tasks/m12/m12-05-my-path.md) |
| M12-06 | Parent area: make and give paths | 6 | M12-04 | M | [card](tasks/m12/m12-06-path-builder.md) |
| M12-07 | Parent area: four weeks of time and path progress | 7 | M12-06 | M | [card](tasks/m12/m12-07-supervision-view.md) |
| M12-TB | Gate: paths and supervision in the app | 8 | M12-05…M12-07 | M | [card](tasks/m12/m12-tb-app-tests.md) |
| M12-08 | Security and privacy review | 9 | M12-TB | M | [card](tasks/m12/m12-08-security-review.md) |
| M12-09 | Milestone review | 10 | M12-08 | M | [card](tasks/m12/m12-09-milestone-review.md) |

## M13: Lively lessons
**Approved 2026-12-23** ([plan](m13-plan.md)). Scenes and more Nunu in lessons. Out of scope: the editor (M15) and AI (M16).

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M13-00 | Approve the plan and the rule changes | 1 | – | U | [card](tasks/m13/m13-00-approve-plan.md) |
| M13-01 | Art: ten new Nunu poses | 2 | M13-00 | U | [card](tasks/m13/m13-01-nunu-poses.md) |
| M13-02 | Art: two backgrounds, four friends | 2 | M13-00 | U | [card](tasks/m13/m13-02-scene-art.md) |
| M13-03 | Scene format in the lesson schema | 2 | M13-00 | M | [card](tasks/m13/m13-03-scene-schema.md) |
| M13-04 | Nunu's wardrobe: scarf, backpack, head items | 3 | M13-03 | M | [card](tasks/m13/m13-04-nunu-wardrobe.md) |
| M13-05 | Scene files: build, load, keep offline | 3 | M13-03 | M | [card](tasks/m13/m13-05-scene-files.md) |
| M13-06 | Kids: the scene on the lesson screen | 4 | M13-04, M13-05 | M | [card](tasks/m13/m13-06-lesson-scene.md) |
| M13-07 | Kids: the right pose at the right moment | 5 | M13-06 | M | [card](tasks/m13/m13-07-nunu-acting.md) |
| M13-TA | Gate: scenes and Nunu in lessons | 6 | M13-03…M13-07 | M | [card](tasks/m13/m13-ta-tests.md) |
| M13-08 | Final pictures in place | 7 | M13-01, M13-02, M13-TA | M | [card](tasks/m13/m13-08-final-art.md) |
| M13-09 | Security review | 8 | M13-08 | M | [card](tasks/m13/m13-09-security-review.md) |
| M13-10 | Milestone review | 9 | M13-09 | M | [card](tasks/m13/m13-10-milestone-review.md) |

## M18: One place for languages
**Built before M14** (chosen 2026-12-24); approved 2026-12-24 ([plan](m18-plan.md)). Out of scope: adding languages ([M19, proposal](languages-plan.md)).

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M18-00 | Approve the plan | 1 | – | U | [card](tasks/m18/m18-00-approve-plan.md) |
| M18-01 | Tests for today's language behavior | 2 | M18-00 | M | [card](tasks/m18/m18-01-characterization-tests.md) |
| M18-02 | Shared package for languages | 3 | M18-01 | M | [card](tasks/m18/m18-02-language-package.md) |
| M18-03 | Kids app uses it | 4 | M18-02 | M | [card](tasks/m18/m18-03-kids-app.md) |
| M18-04 | Studio uses it | 4 | M18-02 | M | [card](tasks/m18/m18-04-studio.md) |
| M18-05 | API: one list of languages | 4 | M18-02 | M | [card](tasks/m18/m18-05-api.md) |
| M18-06 | Guards against new fixed pairs | 5 | M18-03…M18-05 | M | [card](tasks/m18/m18-06-guards.md) |
| M18-07 | An unknown language no longer breaks a file | 6 | M18-06 | M | [card](tasks/m18/m18-07-unknown-language.md) |
| M18-TA | Gate: languages | 7 | M18-02…M18-07 | M | [card](tasks/m18/m18-ta-tests.md) |
| M18-08 | Security review | 8 | M18-TA | M | [card](tasks/m18/m18-08-security-review.md) |
| M18-09 | Milestone review | 9 | M18-08 | M | [card](tasks/m18/m18-09-milestone-review.md) |

## M20: Lessons with a language
**Built after M18, before M14** (chosen 2026-12-24); the cards wait for approval ([plan](m20-plan.md)).

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M20-00 | Approve the M20 plan | 1 | M18-09 | U | [card](tasks/m20/m20-00-approve-plan.md) |
| M20-01 | Database: indexes, unique names, cleanup | 2 | M20-00 | M | [card](tasks/m20/m20-01-database.md) |
| M20-04 | Kids: question and answers in one language | 2 | M20-00 | M | [card](tasks/m20/m20-04-one-language.md) |
| M20-02 | API: create a lesson in a level | 3 | M20-01 | M | [card](tasks/m20/m20-02-create-lesson-api.md) |
| M20-05 | Content: the four mixed questions | 3 | M20-04 | M | [card](tasks/m20/m20-05-mixed-questions.md) |
| M20-03 | Studio: new lesson with its language | 4 | M20-02, M20-04 | M | [card](tasks/m20/m20-03-studio-new-lesson.md) |
| M20-TA | Gate: lessons with a language | 5 | M20-01, M20-02, M20-03, M20-04, M20-05 | M | [card](tasks/m20/m20-ta-tests.md) |
| M20-06 | Security review | 6 | M20-TA | M | [card](tasks/m20/m20-06-security-review.md) |
| M20-07 | Milestone review | 7 | M20-06 | M | [card](tasks/m20/m20-07-milestone-review.md) |

## M21: More question formats
**Built after M20, before M14** (chosen 2026-12-24); the cards wait for approval ([plan](m21-plan.md)).

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M21-00 | Approve the M21 plan | 1 | M20-07 | U | [card](tasks/m21/m21-00-approve-plan.md) |
| M21-01 | One definition per format | 2 | M21-00 | M | [card](tasks/m21/m21-01-one-definition.md) |
| M21-02 | Generated list for the API, and older apps | 3 | M21-01 | M | [card](tasks/m21/m21-02-list-and-older-apps.md) |
| M21-03 | Multiple choice | 4 | M21-02 | M | [card](tasks/m21/m21-03-multi-choice.md) |
| M21-04 | Sorting into groups | 5 | M21-03 | M | [card](tasks/m21/m21-04-sort-groups.md) |
| M21-05 | Fill in the blank | 6 | M21-04 | M | [card](tasks/m21/m21-05-fill-blank.md) |
| M21-06 | Short answer | 7 | M21-05 | M | [card](tasks/m21/m21-06-short-answer.md) |
| M21-07 | Studio: choose a format | 8 | M21-06 | M | [card](tasks/m21/m21-07-studio-formats.md) |
| M21-08 | Content: 14 new questions | 8 | M21-06 | M | [card](tasks/m21/m21-08-content.md) |
| M21-TA | Gate: question formats | 9 | M21-07, M21-08 | M | [card](tasks/m21/m21-ta-tests.md) |
| M21-09 | Security review | 10 | M21-TA | M | [card](tasks/m21/m21-09-security-review.md) |
| M21-10 | Milestone review | 11 | M21-09 | M | [card](tasks/m21/m21-10-milestone-review.md) |

## M14: Art corner and learning record
**Approved 2026-12-23; starts after M21** ([plan](m14-plan.md)).

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M14-00 | Approve the M14 plan | 1 | M21-10 | U | [card](tasks/m14/m14-00-approve-plan.md) |
| M14-01 | Art: coloring pictures and the art raft | 2 | M14-00 | U | [card](tasks/m14/m14-01-coloring-pictures.md) |
| M14-02 | Shared format and the first five pictures | 2 | M14-00 | M | [card](tasks/m14/m14-02-art-format.md) |
| M14-03 | Drawing engine | 2 | M14-00 | M | [card](tasks/m14/m14-03-drawing-engine.md) |
| M14-04 | API: learning record for lessons and the Art corner | 2 | M14-00 | M | [card](tasks/m14/m14-04-record-api.md) |
| M14-05 | API: coloring pictures and crayons | 3 | M14-02, M14-04 | M | [card](tasks/m14/m14-05-pictures-api.md) |
| M14-06 | Kids: drawings on the device | 3 | M14-02, M14-03 | M | [card](tasks/m14/m14-06-drawings-store.md) |
| M14-07 | Kids: record lessons and Art corner time | 3 | M14-04 | M | [card](tasks/m14/m14-07-record-app.md) |
| M14-08 | Kids: drawing screen | 4 | M14-06, M14-07 | M | [card](tasks/m14/m14-08-drawing-screen.md) |
| M14-10 | Parent area: lesson record, Art corner, sign-out warning | 4 | M14-06, M14-07 | M | [card](tasks/m14/m14-10-parent-record.md) |
| M14-TA | Gate: API for record, pictures and crayons | 4 | M14-04, M14-05 | M | [card](tasks/m14/m14-ta-api-tests.md) |
| M14-09 | Kids: Art corner on the map, gallery, limits | 5 | M14-07, M14-08 | M | [card](tasks/m14/m14-09-map-gallery.md) |
| M14-11 | Studio: pictures and crayons | 5 | M14-05, M14-08 | M | [card](tasks/m14/m14-11-studio.md) |
| M14-TB | Gate: Art corner and learning record from end to end | 6 | M14-TA, M14-07, M14-08, M14-09, M14-10, M14-11 | M | [card](tasks/m14/m14-tb-app-tests.md) |
| M14-12 | Security and privacy review | 7 | M14-TB | M | [card](tasks/m14/m14-12-security-privacy-review.md) |
| M14-13 | Milestone review | 8 | M14-01, M14-12 | M | [card](tasks/m14/m14-13-milestone-review.md) |

## M15: Scene maker in the Studio
**Approved 2026-12-23; starts after M14** ([plan](m15-plan.md), [design](../01-product/scene-maker-spec.md)).

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M15-00 | Approve the M15 plan | 1 | M14-13 | U | [card](tasks/m15/m15-00-approve-plan.md) |
| M15-01 | Art: four themes | 2 | M15-00 | U | [card](tasks/m15/m15-01-theme-art.md) |
| M15-02 | API: scenes, drafts and versions | 2 | M15-00 | M | [card](tasks/m15/m15-02-scenes-api.md) |
| M15-03 | Kids: scene preview for the editor | 2 | M15-00 | M | [card](tasks/m15/m15-03-scene-preview.md) |
| M15-04 | New clothes and celebrations | 3 | M15-02, M15-03 | M | [card](tasks/m15/m15-04-clothes-cheers.md) |
| M15-05 | API: where scenes are used, catalog and import | 3 | M15-02 | M | [card](tasks/m15/m15-05-scene-use-api.md) |
| M15-06 | Studio: scenes page | 3 | M15-02 | M | [card](tasks/m15/m15-06-scenes-page.md) |
| M15-07 | Studio: editor logic | 4 | M15-06 | M | [card](tasks/m15/m15-07-editor-logic.md) |
| M15-10 | Studio: scene of an island or lesson, Nunu's pose | 4 | M15-05, M15-06 | M | [card](tasks/m15/m15-10-choose-scenes.md) |
| M15-TA | Gate: scenes API | 4 | M15-02, M15-05 | M | [card](tasks/m15/m15-ta-api-tests.md) |
| M15-08 | Studio: editor canvas | 5 | M15-03, M15-04, M15-07 | M | [card](tasks/m15/m15-08-editor-canvas.md) |
| M15-09 | Studio: pictures, movement, celebration, outfit | 6 | M15-08 | M | [card](tasks/m15/m15-09-editor-panels.md) |
| M15-11 | Studio: checks and publishing | 7 | M15-09 | M | [card](tasks/m15/m15-11-checks-publish.md) |
| M15-TB | Gate: from an empty scene to the child's lesson | 8 | M15-TA, M15-04, M15-10, M15-11 | M | [card](tasks/m15/m15-tb-studio-tests.md) |
| M15-12 | Templates with the final art | 9 | M15-01, M15-TB | M | [card](tasks/m15/m15-12-templates.md) |
| M15-13 | Security review | 10 | M15-TB | M | [card](tasks/m15/m15-13-security-review.md) |
| M15-14 | Milestone review | 11 | M15-13 | M | [card](tasks/m15/m15-14-milestone-review.md) |

## M16: AI access (MCP)
**Approved 2026-12-23; starts after M15** ([plan](m16-plan.md), [spec](../01-product/ai-access-spec.md)). Claude, Codex and other AI tools design content as drafts; only the user publishes.

| ID | Task | W | Depends on | Model | Card |
|---|---|---|---|---|---|
| M16-00 | Approve the M16 plan | 1 | M15-14 | U | [card](tasks/m16/m16-00-approve-plan.md) |
| M16-15 | API: close the gaps in today's code (built with M13) | 2 | M13-00 | M | [card](tasks/m16/m16-15-close-gaps.md) |
| M16-01 | API: accounts, requests and guests | 3 | M16-00, M16-15 | M | [card](tasks/m16/m16-01-access-api.md) |
| M16-16 | Second step for the admin sign-in | 4 | M16-01 | M | [card](tasks/m16/m16-16-admin-second-step.md) |
| M16-14 | API: sign-in for AI tools | 5 | M16-16 | M | [card](tasks/m16/m16-14-ai-sign-in.md) |
| M16-02 | API: new levels, full content checks | 6 | M16-14 | M | [card](tasks/m16/m16-02-lessons-api.md) |
| M16-07 | Studio: accounts, guests and connecting | 6 | M16-14 | M | [card](tasks/m16/m16-07-studio-access.md) |
| M16-03 | API: proposals | 7 | M16-02 | M | [card](tasks/m16/m16-03-proposals-api.md) |
| M16-04 | API: MCP server and usage metrics | 8 | M16-03 | M | [card](tasks/m16/m16-04-mcp-server.md) |
| M16-08 | Studio: inbox | 8 | M16-03, M16-07 | M | [card](tasks/m16/m16-08-studio-inbox.md) |
| M16-05 | MCP tools: lessons and curriculum | 9 | M16-04 | M | [card](tasks/m16/m16-05-lesson-tools.md) |
| M16-06 | MCP tools: pictures, Art corner, scenes, ideas | 9 | M16-04 | M | [card](tasks/m16/m16-06-design-tools.md) |
| M16-09 | Studio: usage metrics | 9 | M16-04, M16-07 | M | [card](tasks/m16/m16-09-studio-usage.md) |
| M16-10 | Guides for the AI | 9 | M16-04 | M | [card](tasks/m16/m16-10-ai-guides.md) |
| M16-TA | Gate: from an AI tool to the child's lesson | 10 | M16-05, M16-06, M16-08, M16-09, M16-10 | M | [card](tasks/m16/m16-ta-tests.md) |
| M16-TS | Gate: attack tests | 11 | M16-TA | M | [card](tasks/m16/m16-ts-attack-gate.md) |
| M16-11 | Design with Claude and Codex | 12 | M16-TS | U | [card](tasks/m16/m16-11-real-tools.md) |
| M16-12 | Security review | 13 | M16-11 | M | [card](tasks/m16/m16-12-security-review.md) |
| M16-13 | Milestone review | 14 | M16-12 | M | [card](tasks/m16/m16-13-milestone-review.md) |

## M17: AI inside the Studio
Rows only ([outline](../01-product/ai-access-spec.md#later-ai-inside-the-studio)). Blocked until an AI provider is chosen ([open question 7](../01-product/open-questions.md)).

| ID | Task | W | Depends on | Model |
|---|---|---|---|---|
| M17-00 | Choose the provider and a monthly limit; approve the full plan and cards | 1 | M16-13 | U |
| M17-01 | API: AI assistant that uses the MCP tools' services; cost limit and usage | 2 | M17-00 | M |
| M17-02 | Studio: "Design with AI" in the lesson editor (replaces today's unfinished drafting code) | 3 | M17-01 | M |
| M17-03 | Studio: the same in the scene editor and the Art corner | 4 | M17-02 | M |
| M17-TA | Gate: good, wrong and unsafe answers; limit reached | 5 | M17-03 | M |
| M17-04 | Security review: key, costs, instructions hidden in text | 6 | M17-TA | M |
| M17-05 | Milestone review | 7 | M17-04 | M |
