---
category: decisions
title: "Decision log"
status: living
updated: 2026-12-17
related:
  - 01-product/vision-and-decisions.md
  - 01-product/open-questions.md
---

# Decision log

Newest first. Each entry: date, decision, why, and where the details live.

| Date | Decision | Why | Details |
|---|---|---|---|
| 2026-12-17 | M2 kids app loads static packs with small fetch hooks, **no TanStack Query yet** | The kids app is at 120 of its 150 KB budget; packs are static, cache-first files. TanStack Query arrives with the API (M3), lazy-loaded | [M2 cards](../08-delivery/roadmap-tasks.md#m2-kids-player-offline-no-backend) |
| 2026-12-17 | Lesson packs are built from `content/seed` + `content/catalog.json` into git-ignored `apps/kids/public/packs/` (`build-packs`) until the CMS publishes to R2 | Keeps one source of truth for seed content and lets the player use the real pack URLs and manifests offline | [Pack format](../03-content/lesson-pack-format.md) |
| 2026-12-17 | Schema v1 additions: `drag-match`, `count-objects`, `sequence`; optional `hint` on every activity; every item has a `label` (accessible name, `hideLabel` to show only the picture) and may use an emoji `symbol`; `listen-and-pick` requires `targetCaption`; pack manifest + catalog schemas | Completes the 5 MVP templates; nothing depends on sound alone (captions are the text fallback); seed packs need no art files | [Pack format](../03-content/lesson-pack-format.md) |
| 2026-12-17 | Stars: ≥ 80% of activities right on the first try → 3, ≥ 50% → 2, otherwise 1 (finishing always earns a star), capped at the pack's `rewards.stars` | Kind scoring with no loss for retries; simple to explain to parents | [M2-02](../08-delivery/tasks/m2/m2-02-pure-logic.md) |
| 2026-12-17 | 3G test profile for the first-screen budget: 750 kbit/s down, 250 kbit/s up, 300 ms RTT | "Slow 3G" had no fixed definition, so the budget could not be tested | [Overview](../04-architecture/overview.md) |
| 2026-12-17 | Heading font **Baloo 2** replaces Fredoka | Fredoka has no Vietnamese subset, so VI headings fell back to another font for ữ, ế, ể (found in the M1-07 visual review). Baloo 2 is rounded, OFL and has Vietnamese | [UX/UI guidelines](../02-brand/ux-ui-guidelines.md) |
| 2026-12-16 | Art style split: maps, islands and backgrounds in soft 2D watercolor storybook style; Nunu and characters stay 3D cartoon | The approved M1-03 art came out 2D; flat, quiet backgrounds keep Nunu and the lesson in focus. Amends the earlier "cute 3D cartoon style" for backgrounds only | [Mascot doc](../02-brand/mascot-nunu.md#world-map-and-island-versions) |
| 2026-12-15 | M1 prototype screens use placeholder art and no longer wait for the user's art (M1-03); shared layout components split out as M1-09 | Code work isn't blocked by art; M2 swaps placeholders for real art through the image pipeline | [Roadmap M1](../08-delivery/roadmap-tasks.md) |
| 2026-12-15 | Bundle budget uses `@size-limit/file` (gzip size only) instead of `@size-limit/preset-app`; `.npmrc` hoists `@size-limit/*` | preset-app pulls a headless Chrome toolchain with 7 high-severity advisories, for a load-time metric we don't use | [M0-06](../08-delivery/tasks/m0/m0-06-kids-app-shell.md) |
| 2026-12-15 | `pnpm audit` ignores GHSA-x6wp-rfwh-hcx7 and GHSA-5854-jvxx-2cg9 (`package.json` → `pnpm.auditConfig`); workspace package renamed to `@dreamylearn/content` | False positive: pnpm audit treats our `content/` workspace folder as the unrelated npm package `content`, which is not installed. Remove the ignore if that package is ever added | [Security](../05-policies/security.md) |
| 2026-12-15 | **Skills are judged by evidence**: they keep only steps that agents would otherwise miss. Steps agents already do well are cut, and a line is added only for a mistake that actually happened. Reviewed at each milestone (`skill-upkeep`) | Shorter skills cost fewer tokens and agents follow them more reliably; the M0 Haiku runs showed which steps matter | [Skills](../07-engineering/skills.md#review-notes) |
| 2026-12-15 | **Temporary files are cleaned up at every milestone end** (`cleanup.py`, dry run first); agents keep throwaway files out of the repo | Keep the repo and disk lean; avoid stale worktrees/branches confusing later agents | [Execution model](../08-delivery/execution-model.md) |
| 2026-12-15 | **Project rules are maintained with the `project-rules` skill**: full rule in its topic doc, one line in `AGENTS.md` (always loaded), decision-log entry, propagated to skills/cards/checks; checked at each milestone | One source per rule, no drift, low token cost | [Skills](../07-engineering/skills.md) |
| 2026-12-15 | Tooling pins from M0-01: TypeScript 6.x (typescript-eslint doesn't support TS 7 yet); `@babel/core` override 7.29.19 (eslint-plugin-react-hooks needs an unpublished helper version). Prettier skips Markdown (docs are checked by `check_docs.py`) | Keep lint/install working; revisit when Dependabot offers fixes | [M0-01](../08-delivery/tasks/m0/m0-01-repo-tooling.md) |
| 2026-12-15 | **All sub-agents run on Haiku** (builders and test runners); the main agent writes Haiku-ready cards (exact files, content/outlines, commands, tests) and diagnoses failures. **Tests run once per completed feature** (test gate), not per task; CI still runs everything on every push | Lowest cost with quality kept through precise planning, review and feature-level testing | [Execution model](../08-delivery/execution-model.md) |
| 2026-12-15 | Calm, low-saturation, mostly neutral palette (replaces the bright session palette) + eye-health features | Bright, varied colors distract and tire young eyes; myopia risk is driven mainly by long close-up screen time, so we also add breaks and time limits | [Color & eye comfort](../02-brand/color-and-eye-comfort.md) |
| 2026-12-15 | Tablet-first responsive UI for phone, iPad and desktop; 56 px child targets, ≥ 20 px text, one primary action, max 3 navigation levels | Children 6–8 must use it alone, mostly on tablets | [UX/UI guidelines](../02-brand/ux-ui-guidelines.md) |
| 2026-12-15 | Security is a priority: no secrets in GitHub (layered: gitignore, gitleaks hook + CI, GitHub push protection), secure-by-default rules, and a security review closing every milestone | The app holds children's and parents' data | [Security](../05-policies/security.md) |
| 2026-12-15 | Delivery model: orchestrator (Opus) plans and reviews; sub-agents (Haiku/Sonnet) execute self-contained task cards in parallel waves in isolated worktrees; `status.md` is the handoff entry point | Lower cost, parallel speed, quality through review, and instant handoff to any agent | [Execution model](../08-delivery/execution-model.md) |
| 2026-12-15 | Package repeated workflows as thin project skills in `.claude/skills/` (docs remain the source of truth), maintained every milestone | Save tokens and keep the three AI agents consistent | [Project skills](../07-engineering/skills.md) |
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
