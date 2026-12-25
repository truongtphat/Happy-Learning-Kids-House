# AGENTS.md — rules for every AI agent (Claude, Gemini, Codex)

This repo is built by one developer with several AI coding agents. These rules keep the agents consistent.

## Read first
0. **Executing or continuing work?** Read `docs/08-delivery/status.md` and run `python .claude/skills/orchestrate/scripts/tasks.py ready`; then open only the task cards you'll work on (`orchestrate` / `run-task` skills). You don't need the rest of this list for that.
1. `docs/README.md`: the documentation index (docs are organized by category folder).
2. `docs/01-product/vision-and-decisions.md`: key decisions. **Do not contradict them.** If a change is needed, propose it and record it in `docs/06-decisions/decision-log.md` first.
3. The topic docs for your task (for code: `docs/07-engineering/` + `docs/04-architecture/`; for lessons: `docs/03-content/`).
4. `docs/00-ideas/DreamyLearn_Session_Summary.md`: visual and UX direction.

## Skills (reusable workflows)
Before a task, check `.claude/skills/*/SKILL.md` for a matching workflow and follow it (Claude Code loads them automatically; Gemini and Codex read the file). Registry and rules: `docs/07-engineering/skills.md`. When you change a doc path, command or rule that a skill uses, update that skill in the same commit.

## Product in one line
DreamyLearn: an offline-first, bilingual (EN default, VI) learning PWA for children aged 6–8. World map → island → lesson. Free MVP, Language + Math islands only.

## Stack (do not change without a decision-log entry)
- Frontend: React + Vite + TypeScript, Tailwind, i18next, Dexie, vite-plugin-pwa (TanStack Query, Zustand: decided, not in use; [what is used and why](docs/04-architecture/tech-stack.md)). pnpm workspaces.
- Backend: .NET 10 ASP.NET Core Minimal API, EF Core + Npgsql, PostgreSQL.
- Hosting: Cloudflare Pages + R2; API on a small VPS behind Cloudflare Tunnel.

## Non-negotiable rules
- **Offline-first:** the kids app must never block gameplay on a network request. Progress goes to the IndexedDB queue first, then syncs.
- **Performance budgets** (`docs/04-architecture/overview.md`): kids app initial JS ≤ 150 KB gzipped. No heavy libraries in `apps/kids` without justification. Lazy-load anything not needed for the first screen.
- **Database:** well designed, extendable, fast above all: every family query uses an index, no lesson play touches the database, the database enforces its rules, more of the same is a row and not a column ([rules](docs/04-architecture/database-design.md)).
- **i18n:** no hard-coded user-facing strings. UI text goes in `en.json` + `vi.json`; lesson text is `{ en, vi }`; a question and its answers are always in the same language ([rule](docs/03-content/bilingual-model.md#questions-and-answers)). Add both languages in the same change (mark machine translations `// TODO(review-vi)` if unsure).
- **Lesson content is data:** validate against `packages/lesson-schema`. Add a new activity template only when the existing nine cannot express the lesson.
- **AI tools make drafts, only an admin publishes** ([workflow](docs/03-content/content-workflow.md)).
- **Audio fallback:** preferred voice → other voice → text. A missing audio file must never break a lesson.
- **Child safety:** no ads, no third-party trackers/analytics SDKs, no external links in the kid area, no collection of child PII beyond the data model. Children learn under adult supervision; data about a child, including online time, is only for that supervision and the child's development ([rule](docs/05-policies/child-safety-and-privacy.md#adult-supervision-and-online-time)). Parent-only features go behind the parent gate.
- **Kind, clear, calm UX (`docs/02-brand/ux-ui-guidelines.md`, `color-and-eye-comfort.md`):** works on phone, iPad and desktop; one primary action per screen; child tap targets ≥ 56 px, body text ≥ 20 px; icon + label + audio; palette tokens only (calm, low saturation, ≤ 2 accents per screen); no shaming copy, punishing timers, streak pressure or leaderboards; honor `prefers-reduced-motion`. Use the `ux-review` skill for any UI work.
- **No copied IP:** original art, names and characters only. KeyJoy (or any other product) is inspiration, never a source of assets.
- **Security first (`docs/05-policies/security.md`):** never commit secrets, keys, tokens, passwords, connection strings or personal data, anywhere (code, docs, tests, CI). Real values live only in a git-ignored `.env`, GitHub encrypted secrets, or the server. `.env.example` holds placeholders only. Follow the secure-by-default rules (auth, authorization per parent, input validation, no unsafe HTML, CSP). If you see a secret, stop and tell the user: it must be rotated. Every milestone ends with a security review (`security-review` skill).

## Code quality (full rules: `docs/07-engineering/`)
- **Clean, modular, component-based, reusable.** Feature-first folders; small single-purpose functions and components; logic in hooks/services/pure functions, not in UI or endpoints.
- **Reuse** shared code via `shared/` or `packages/*` once it appears 2–3 times. Don't abstract speculatively.
- **Clear, meaningful names**; no vague abbreviations; one domain vocabulary (island, level, lesson, activity, lesson pack, voice, child profile, progress event, reward).
- **Minimal comments:** short and only where they explain *why*. No commented-out code.
- **Framework CLI first:** scaffold projects, add dependencies and generate migrations/clients with the tools (`dotnet new`, `pnpm create vite@<pinned>`, `pnpm add`, `dotnet add package`, `dotnet ef`), then trim the output; hand-write only domain logic ([rule](docs/07-engineering/coding-standards.md#8-use-the-framework-cli-for-mechanical-work)).
- **Refactor safely:** green tests first → add characterization tests if coverage is missing → small steps → all tests green. Never mix refactors with behavior changes; never delete or weaken a test to pass CI.

## Working conventions
- **Plan fully before executing:** a new plan or milestone is completely defined and approved before work starts. If a change affects remaining tasks, dependencies, timelines or deliverables, stop and update the whole affected plan first ([rule](docs/08-delivery/execution-model.md#planning-before-execution)).
- Small, focused changes; one milestone task per branch: `feat/m2-lesson-player`, `fix/...`.
- Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`).
- TypeScript `strict`. C# nullable enabled, warnings as errors.
- Tests: Vitest for TS, xUnit for .NET. New logic ships with tests; sync/merge logic must be tested.
- After any API change: regenerate `packages/api-client` from OpenAPI.
- Update the docs when a decision changes, and say so in the commit message.
- Temp files go in your scratchpad, not the repo; merged worktrees, temp branches and build/test artifacts are removed at every milestone end ([execution model](docs/08-delivery/execution-model.md)).
- **Every milestone ends with a full end-to-end run and recorded demos**, which the user reviews before the merge to `main` ([rule](docs/08-delivery/execution-model.md#end-to-end-run-and-demos-for-the-user)).
- **New or changed rule from the user** → follow the `project-rules` skill (topic doc + one line here + decision log + update affected skills, cards and checks).

## Documentation rules
- **Everything written about the project is a doc in `docs/`, in the matching category folder** (`01-product`, `02-brand`, `03-content`, `04-architecture`, `05-policies`, `06-decisions`, `07-engineering`, `08-delivery`; `00-ideas` is history and stays read-only).
- One topic per file, kebab-case names; add every new doc to the index in `docs/README.md`.
- Every doc starts with YAML front-matter (`category`, `title` in quotes, `status`, `updated`, `related`). Allowed values are listed in `docs/README.md`. Bump `updated` (and `status` if needed) on every change.
- Record every decision in `docs/06-decisions/decision-log.md` (date, decision, why, link).
- Link between docs instead of copying text, so each fact lives in one place.
- **Technical docs change in the same commit as the code:** libraries, tables, flows with their diagrams, patterns, settings, error codes, always with the why ([what to update when](docs/07-engineering/technical-documentation.md)); `check_tech_docs.py` compares them with the code.
- **README after every milestone:** update Highlights and AI factor, and add or refresh an image or short GIF in `docs/readme-media/` ([rule](docs/07-engineering/readme-maintenance.md)).
