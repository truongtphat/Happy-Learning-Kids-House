---
category: delivery
title: "M0-06 Kids app shell"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/overview.md
  - 03-content/bilingual-model.md
id: M0-06
milestone: M0
wave: 3
depends_on: [M0-01, M0-04]
model: sonnet
owns: [apps/kids/]
---

# M0-06 Kids app shell

## Goal
An installable, offline-capable PWA shell for children with EN/VI i18n, routing, shared UI tokens, tests and a bundle-size budget. It renders one welcome screen and no features yet.

## Context (read only these)
- `docs/04-architecture/overview.md` § Performance budgets
- `docs/04-architecture/tech-stack.md` § Frontend
- `docs/03-content/bilingual-model.md`
- `docs/02-brand/ux-ui-guidelines.md` §2 (devices, safe areas, `dvh`, iOS audio) and §4 (text)
- `docs/07-engineering/coding-standards.md` §2 (feature-first layout) and §3
- `packages/ui/src/` (created by M0-04): use `Button` and `theme.css`

## Steps
1. Vite + React 19 + TS app `apps/kids` (`"name": "kids"`), extends the base tsconfig. Depends on `@dreamylearn/ui` (`workspace:*`).
2. Layout: `src/app/` (App, router, providers), `src/features/welcome/` (WelcomeScreen + test), `src/shared/i18n/` (setup), `src/locales/en.json`, `src/locales/vi.json`.
3. Tailwind v4 via `@tailwindcss/vite`; import `@dreamylearn/ui/theme.css`.
4. Fonts: self-host Fredoka + Nunito (Latin + Vietnamese subsets, woff2) via `@fontsource/fredoka` and `@fontsource/nunito`, importing only the needed weights.
5. i18n: `i18next` + `react-i18next`, default `en`, fallback `en`, `vi` available. The language is stored in `localStorage` for now.
6. Router: React Router 7, a single route `/` → `WelcomeScreen` ("Hello, Explorer!" / "Xin chào, nhà thám hiểm!", plus a language toggle using `Button`).
6b. Responsive base: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, safe-area padding on the app shell, `min-height: 100dvh`. The welcome screen is centered with a max width and works at 375, 820 and 1366 px widths.
7. PWA: `vite-plugin-pwa` (`generateSW`, `registerType: 'autoUpdate'`), manifest name "DreamyLearn", theme color `#FAF7F2` (paper), background color `#FAF7F2`, placeholder icons (192/512 PNG, solid color). The app shell is precached.
8. Tests (Vitest + RTL + jsdom): the welcome screen shows the EN text; toggling shows the VI text; a test fails if any key in `en.json` is missing from `vi.json`.
9. Bundle budget: `size-limit` (`@size-limit/preset-app`) with `"limit": "150 KB"` on the built JS (gzip); script `size`.
10. Scripts: `dev`, `build`, `preview`, `typecheck`, `test`, `size`.

## Acceptance criteria
- [ ] `pnpm --filter kids test` passes (≥ 3 tests)
- [ ] `pnpm --filter kids typecheck` and `build` pass
- [ ] `pnpm --filter kids size` passes the 150 KB budget
- [ ] `pnpm --filter kids preview` → the app loads, and after the first load it still loads with the network offline (DevTools)
- [ ] `pnpm lint` and `pnpm format:check` exit 0
- [ ] No hard-coded user-facing strings outside the locale files
- [ ] At 375 px, 820 px (portrait and landscape) and 1366 px widths: no horizontal scroll, text ≥ 20 px, button ≥ 56 px tall

## Out of scope
- Map, lessons, Dexie, TanStack Query, Zustand (added when first needed in M2).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
