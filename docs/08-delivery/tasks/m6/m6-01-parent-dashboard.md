---
category: delivery
title: "M6-01 Parent dashboard (play time, lessons, skills)"
status: in-progress
updated: 2026-12-20
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-01
milestone: M6
feature: M6-FB
type: build
wave: 5
depends_on: [M6-18]
model: haiku
owns: [apps/kids/src/features/parent/dashboard/]
---

# M6-01 Parent dashboard (play time, lessons, skills)

## Goal
`DashboardScreen` shows one child's summary from `GET /children/{id}/summary` ([spec](../../../01-product/m6-parent-area-spec.md#parent-dashboard)): minutes per day for the last 7 days, totals, skills as "x of y lessons", and the latest lessons. Calm wording, no ranking or comparison. It is a component only: M6-17 puts it in a tab.

## Files
| File | Purpose |
|---|---|
| `parent/dashboard/summary-api.ts` | `getChildSummary(childId)` |
| `parent/dashboard/summary-format.ts` | pure helpers |
| `parent/dashboard/PlayDaysChart.tsx` | 7 bars, plain CSS, no chart library |
| `parent/dashboard/DashboardScreen.tsx` | the screen: props `{ child: ChildProfile }` |

## Steps
1. `summary-api.ts`:
   ```ts
   export type ChildSummary = components['schemas']['SummaryResponse'];
   export function getChildSummary(childId: string) {
     const client = getApiClient();
     return callApi(() => withSession(() => client.GET('/children/{id}/summary', { params: { path: { id: childId } } })));
   }
   ```
   (`callApi` from `../call-api`, `withSession` from `../session`, `getApiClient` from `../../../shared/api/api-client`.) The generated numbers may be typed `number | string`: convert with `Number(…)` in `summary-format.ts`.
2. `summary-format.ts`: `toMinutes(seconds: number | string): number` (`Math.round(Number(seconds) / 60)`); `barPercent(seconds, maxSeconds): number` (0 when max is 0; otherwise `Math.max(4, round(100 * seconds / max))` for seconds > 0, and 0 for 0 seconds); `weekdayLabel(isoDate: string, language: string): string` using `new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))`.
3. `PlayDaysChart.tsx`: props `{ days: ChildSummary['playDays'] }`. An `<ol>` of 7 `<li>`; each has a bar `<div aria-hidden>` whose height is `barPercent(...)`% of a fixed `h-24` track (palette tokens only: `bg-primary-soft` bar on `bg-surface-muted` track, as the break countdown does), the weekday label, and the text `t('dashboard.minutes', { count: toMinutes(seconds) })`. The list has `aria-label={t('dashboard.chartLabel')}`. Respect reduced motion: no animation.
4. `DashboardScreen.tsx`: use `useLoad`-style state with `useEffect` + `useState<'loading' | 'error' | { summary }>`; reload on `child.id` change; error state shows `t('dashboard.loadError')` and a `Button variant="secondary"` `t('common.retry')`. Layout, in order:
   - `<h2>` `t('dashboard.title', { nickname: child.nickname })`
   - section `t('dashboard.last7')` with `PlayDaysChart`
   - three stat cards: `t('dashboard.lessons')` / `t('dashboard.stars')` / `t('dashboard.tries')` with `totals.lessonsCompleted`, `totals.stars`, `totals.attempts`
   - section `t('dashboard.skills')`: a list, one row per skill: the text `{framework} {code}` and `t('dashboard.skillProgress', { done: lessonsCompleted, total: lessonsTotal })` and a thin progress bar; empty list shows `t('dashboard.skillsEmpty')`
   - section `t('dashboard.recent')`: a list of `lessonId` and `t('dashboard.recentStars', { count: stars })`; empty shows `t('dashboard.recentEmpty')`
   All strings already exist in both locale files; do not edit them. Body text size ≥ the default (no `text-sm`).

## Tests to write (don't run; gate M6-TB runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `summary-format.test.ts` | `toMinutesRounds` | 90 → 2, 29 → 0, `'120'` → 2 |
| | `barPercentIsZeroForNoPlay` | 0 seconds → 0; max 0 → 0; small non-zero → at least 4; max → 100 |
| | `weekdayLabelUsesLanguage` | `'2026-12-21'` gives `Mon` for `en` |
| `PlayDaysChart.test.tsx` | `showsSevenDaysWithMinutes` | 7 list items; a 600-second day shows "10 min" |
| `DashboardScreen.test.tsx` | `showsTotalsSkillsAndRecent` | mock `./summary-api` with a full response; the three totals, one skill "1 of 2 lessons" and one recent lesson are visible |
| | `showsErrorAndRetries` | first call returns `{ ok: false, … }`; error text shows; clicking Retry calls the API again |
| | `showsEmptyStates` | empty skills and recent show the empty messages |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Tabs and child selection (M6-17), lesson titles instead of ids, charts beyond 7 bars, comparing children.

## Report (filled in by the sub-agent)
- **Summary:** Added the parent dashboard component (`DashboardScreen`) with its `PlayDaysChart`, the `getChildSummary` API wrapper and pure format helpers, plus the tests listed in the card.
- **Files changed:** `apps/kids/src/features/parent/dashboard/` (summary-api.ts, summary-format.ts, PlayDaysChart.tsx, DashboardScreen.tsx, summary-format.test.ts, PlayDaysChart.test.tsx, DashboardScreen.test.tsx).
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0 · `pnpm lint` exit 0 (one pre-existing warning in `activities/shared/ItemPicture.tsx`, not touched) · `pnpm format:check` exit 0.
- **Deviations from the card:** The effect does not call `setState` synchronously (the `react-hooks/set-state-in-effect` rule rejects it). Instead the result is stored with its request key (`childId:attempt`) and anything whose key does not match the current request is shown as loading. Same behavior. Tests were written but not run, as the card asks.
- **Notes for the next agent:** `DashboardScreen` lives under `features/parent/dashboard/` and takes `child` as a prop; M6-17 mounts it in a tab. The error view shows `dashboard.loadError` only (the `errorKey` from `callApi` is not shown).
