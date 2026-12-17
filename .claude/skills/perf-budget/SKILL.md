---
name: perf-budget
description: Check DreamyLearn's performance budgets (kids initial JS ≤ 150 KB gzipped, pack sizes, 3G load time) and fix overruns. Use when adding dependencies or screens to apps/kids, when `pnpm --filter kids size` fails, or before a milestone review.
---

# Performance budget

Budgets: `docs/04-architecture/overview.md`. Kids initial JS ≤ 150 KB gzipped (122 KB at the end of M2).

1. `pnpm --filter kids build && pnpm --filter kids size`. The size check measures only the `entry-*.js` chunk (named in `vite.config.ts`).
2. If over budget, find what entered the entry chunk: new heavy imports (zod enters through `@dreamylearn/lesson-schema` validators; Dexie must stay a dynamic import). **First fix: lazy-load routes** in `apps/kids/src/app/routes.tsx` (`lazy: () => import(...)`); this took the entry back from 150.67 to 121.5 KB in M2. Only then consider splitting a package; raising the budget needs a decision-log entry.
3. Features must not import `features/lesson-player` (the lazy chunk) from first-screen code; import small pieces from their own path (e.g. `lesson-player/completion`).
4. Timing: `apps/kids/e2e/perf.spec.ts` (first visit ≤ 3 s on 3G throttle, repeat visit ≤ 1 s, player chunk loads only after a lesson starts); run with `PLAYWRIGHT_CHANNEL=msedge pnpm --filter kids e2e` on Windows.
