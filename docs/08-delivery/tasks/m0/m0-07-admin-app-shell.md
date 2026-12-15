---
category: delivery
title: "M0-07 Admin app shell"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 08-delivery/tasks/m0/m0-06-kids-app-shell.md
id: M0-07
milestone: M0
feature: M0-FC
type: build
wave: 3
depends_on: [M0-01, M0-04]
model: haiku
owns: [apps/admin/]
---

# M0-07 Admin app shell

## Goal
A desktop-first CMS shell ("DreamyLearn Studio"): **not** a PWA, never cached offline. Same structure as the kids app, ready for M4.

## How to build it
Follow **`m0-06-kids-app-shell.md`** steps 1–10 and 13 with these differences only:
| In M0-06 | In M0-07 |
|---|---|
| package name `kids`, folder `apps/kids` | `admin`, `apps/admin` |
| `vite-plugin-pwa`, icons, `.size-limit.json`, `size` script, `size-limit` deps | **leave all out** |
| `@fontsource/fredoka` | leave out (Nunito only) |
| `features/welcome/WelcomeScreen.tsx` | `features/dashboard/DashboardScreen.tsx` |
| locale keys `welcome.*` | `dashboard.title`: "DreamyLearn Studio" / "DreamyLearn Studio"; `dashboard.empty`: "No lessons yet. Lesson tools arrive in a later milestone." / "Chưa có bài học. Công cụ soạn bài sẽ có ở giai đoạn sau." |
| language button | same toggle, `dashboard.switchLanguage`: "Tiếng Việt" / "English" |
| screen layout | `max-w-5xl`, left-aligned, `h1` `text-3xl` |

## Tests to write (don't run; gate M0-TC runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `src/features/dashboard/DashboardScreen.test.tsx` | `shows the studio title` | heading `DreamyLearn Studio` |
| `src/features/dashboard/DashboardScreen.test.tsx` | `shows the empty state` | text starting `No lessons yet` |
| `src/locales/locales.test.ts` | `vi has every key that en has` | same key sets |

## Static checks (all must pass)
- `pnpm install` → exit 0
- `pnpm --filter admin typecheck` → exit 0
- `pnpm --filter admin build` → exit 0 and **no** `apps/admin/dist/sw.js`
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Auth, lesson editor, API calls (M4).

## Report (filled in by the sub-agent)
- **Summary:** Built the `admin` ("DreamyLearn Studio") desktop shell in `apps/admin/`: Vite + React + Router + i18next (EN default, VI), Tailwind with the shared `@dreamylearn/ui` theme, a `DashboardScreen` with the studio title, empty state and language toggle. No PWA, no service worker, no offline cache.
- **Files changed:** `apps/admin/package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `vitest.setup.ts`, `src/main.tsx`, `src/index.css`, `src/app/App.tsx`, `src/shared/i18n/i18n.ts`, `src/locales/en.json`, `src/locales/vi.json`, `src/features/dashboard/DashboardScreen.tsx`, plus the three test files (`DashboardScreen.test.tsx`, `src/locales/locales.test.ts`, written, not run); `pnpm-lock.yaml`.
- **Static checks + results:** `pnpm install` exit 0 · `pnpm --filter admin typecheck` exit 0 · `pnpm --filter admin build` exit 0, no `dist/sw.js` · `pnpm lint` exit 0 · `pnpm format:check` exit 0.
- **Deviations from the card:** `index.html` title is "DreamyLearn Studio" and adds `<meta name="robots" content="noindex">` (internal tool). `main.tsx` loads Nunito only (no Fredoka, as the card says), so headings fall back to the theme's `ui-rounded, system-ui` stack. The Vite config omits the PWA plugin, and the `.size-limit.json`, icons and `size` script were skipped per the table.
- **Notes for the next agent:** Shell build output is about 118 KB gzipped JS, but no budget applies to admin. The kids shell (M0-06) was not on this branch, so the admin setup was built from its steps directly. Reconcile the shared pieces (i18n module, locale parity test) if M0-06 changes them.
