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
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
