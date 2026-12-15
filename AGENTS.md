# AGENTS.md — rules for every AI agent (Claude, Gemini, Codex)

This repo is built by one developer with several AI coding agents. These rules keep the agents consistent.

## Read first
1. `docs/README.md`: the documentation index (docs are organized by category folder).
2. `docs/01-product/vision-and-decisions.md`: key decisions. **Do not contradict them.** If a change is needed, propose it and record it in `docs/06-decisions/decision-log.md` first.
3. The topic docs for your task (for code: `docs/07-engineering/` + `docs/04-architecture/`; for lessons: `docs/03-content/`).
4. `docs/00-ideas/DreamyLearn_Session_Summary.md`: visual and UX direction.

## Product in one line
DreamyLearn: an offline-first, bilingual (EN default, VI) learning PWA for children aged 6–8. World map → island → lesson. Free MVP, Language + Math islands only.

## Stack (do not change without a decision-log entry)
- Frontend: React + Vite + TypeScript, Tailwind, i18next, Dexie, TanStack Query, Zustand, vite-plugin-pwa. pnpm workspaces.
- Backend: .NET 10 ASP.NET Core Minimal API, EF Core + Npgsql, PostgreSQL.
- Hosting: Cloudflare Pages + R2; API on a small VPS behind Cloudflare Tunnel.

## Non-negotiable rules
- **Offline-first:** the kids app must never block gameplay on a network request. Progress goes to the IndexedDB queue first, then syncs.
- **Performance budgets** (`docs/04-architecture/overview.md`): kids app initial JS ≤ 150 KB gzipped. No heavy libraries in `apps/kids` without justification. Lazy-load anything not needed for the first screen.
- **i18n:** no hard-coded user-facing strings. UI text goes in `en.json` + `vi.json`; lesson text is `{ en, vi }`. Add both languages in the same change (mark machine translations `// TODO(review-vi)` if unsure).
- **Lesson content is data:** validate against `packages/lesson-schema`. Add a new activity template only when the existing five cannot express the lesson.
- **Audio fallback:** preferred voice → other voice → text. A missing audio file must never break a lesson.
- **Child safety:** no ads, no third-party trackers/analytics SDKs, no external links in the kid area, no collection of child PII beyond the data model. Parent-only features go behind the parent gate.
- **Kind UX:** no shaming copy, no timers that punish, no aggressive streaks or leaderboards. Tap targets ≥ 48 px. Honor `prefers-reduced-motion`.
- **No copied IP:** original art, names and characters only. KeyJoy (or any other product) is inspiration, never a source of assets.
- **Secrets:** never commit `.env`, keys or connection strings. Use `.env.example`.

## Code quality (full rules: `docs/07-engineering/`)
- **Clean, modular, component-based, reusable.** Feature-first folders; small single-purpose functions and components; logic in hooks/services/pure functions, not in UI or endpoints.
- **Reuse** shared code via `shared/` or `packages/*` once it appears 2–3 times. Don't abstract speculatively.
- **Clear, meaningful names**; no vague abbreviations; one domain vocabulary (island, level, lesson, activity, lesson pack, voice, child profile, progress event, reward).
- **Minimal comments:** short and only where they explain *why*. No commented-out code.
- **Refactor safely:** green tests first → add characterization tests if coverage is missing → small steps → all tests green. Never mix refactors with behavior changes; never delete or weaken a test to pass CI.

## Working conventions
- Small, focused changes; one milestone task per branch: `feat/m2-lesson-player`, `fix/...`.
- Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`).
- TypeScript `strict`. C# nullable enabled, warnings as errors.
- Tests: Vitest for TS, xUnit for .NET. New logic ships with tests; sync/merge logic must be tested.
- After any API change: regenerate `packages/api-client` from OpenAPI.
- Update the docs when a decision changes, and say so in the commit message.

## Documentation rules
- **Everything written about the project is a doc in `docs/`, in the matching category folder** (`01-product`, `02-brand`, `03-content`, `04-architecture`, `05-policies`, `06-decisions`, `07-engineering`; `00-ideas` is history and stays read-only).
- One topic per file, kebab-case names; add every new doc to the index in `docs/README.md`.
- Every doc starts with YAML front-matter (`category`, `title` in quotes, `status`, `updated`, `related`). Allowed values are listed in `docs/README.md`. Bump `updated` (and `status` if needed) on every change.
- Record every decision in `docs/06-decisions/decision-log.md` (date, decision, why, link).
- Link between docs instead of copying text, so each fact lives in one place.
