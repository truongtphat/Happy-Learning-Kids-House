---
category: delivery
title: "M0-07 Admin app shell"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/content-workflow.md
id: M0-07
milestone: M0
wave: 3
depends_on: [M0-01, M0-04]
model: haiku
owns: [apps/admin/]
---

# M0-07 Admin app shell

## Goal
A desktop-first CMS shell (not a PWA, never cached offline) with i18n, routing, shared tokens and tests, ready for the M4 CMS features.

## Context (read only these)
- `docs/04-architecture/tech-stack.md` § Frontend (admin is a separate SPA)
- `docs/07-engineering/coding-standards.md` §2 and §3
- `packages/ui/src/` (from M0-04)

## Steps
1. Vite + React 19 + TS app `apps/admin` (`"name": "admin"`), depends on `@dreamylearn/ui` (`workspace:*`). **No** PWA plugin.
2. Same structure as the kids app: `src/app/`, `src/features/dashboard/`, `src/shared/i18n/`, `src/locales/en.json` + `vi.json`.
3. Tailwind v4 + `@dreamylearn/ui/theme.css`; Nunito font via `@fontsource/nunito`.
4. Route `/` → `DashboardScreen` showing the title "DreamyLearn Studio" (from i18n) and an empty-state message.
5. Tests: the dashboard renders its title; the EN/VI key parity test (same as kids).
6. Scripts: `dev`, `build`, `preview`, `typecheck`, `test`.

## Acceptance criteria
- [ ] `pnpm --filter admin test`, `typecheck` and `build` pass
- [ ] `pnpm lint` and `pnpm format:check` exit 0
- [ ] No service worker is generated in `apps/admin/dist`

## Out of scope
- Auth, lesson editor, API calls (M4).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
