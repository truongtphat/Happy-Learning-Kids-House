---
category: delivery
title: "M6-16 Kids: daily time limit and the see-you-tomorrow screen"
status: in-progress
updated: 2026-12-20
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-16
milestone: M6
feature: M6-FB
type: build
wave: 5
depends_on: [M6-13]
model: haiku
owns: [apps/kids/src/features/time-limit/, apps/kids/src/features/lesson-player/LessonRun.tsx, apps/kids/src/features/lesson-player/LessonRun.test.tsx, apps/kids/src/features/lesson-player/LessonPlayerScreen.tsx, apps/kids/src/features/world-map/WorldMapScreen.tsx, apps/kids/src/features/island/IslandScreen.tsx, apps/kids/src/app/routes.tsx]
---

# M6-16 Kids: daily time limit and the see-you-tomorrow screen

## Goal
A parent can set a daily time limit per child (stored on the device). When the child has played that long today, the app shows a calm "See you tomorrow" screen. It never cuts an activity: the check happens when the child taps **Next** (not on the last activity, so the completion is still saved), and when the map, an island or a lesson opens ([spec](../../../01-product/m6-parent-area-spec.md#settings-parent-area-behind-the-parent-gate)). No timers, no countdowns, no shaming copy.

## Files
| File | Purpose |
|---|---|
| `features/time-limit/time-limit.ts` | pure + storage: options, get/set per child, `isTimeUp` |
| `features/time-limit/time-up.ts` | `isTimeUpNow(): Promise<boolean>` for the active child |
| `features/time-limit/use-time-up-redirect.ts` | hook: on mount, if time is up, `navigate('/time-up', { replace: true })` |
| `features/time-limit/TimeUpScreen.tsx` | the screen (copy the look of `eye-health/BreakReminder.tsx`, but as a full screen via `ScreenFrame`) |
| `features/time-limit/index.ts` | exports `TIME_LIMIT_OPTIONS`, `getTimeLimitMinutes`, `setTimeLimitMinutes`, `isTimeUpNow`, `useTimeUpRedirect` |
| `lesson-player/LessonRun.tsx` | Next button checks the limit |
| `lesson-player/LessonPlayerScreen.tsx`, `world-map/WorldMapScreen.tsx`, `island/IslandScreen.tsx` | one line each: `useTimeUpRedirect();` |
| `app/routes.tsx` | lazy route `/time-up` (same pattern as the other routes; M6-02 adds `/rewards` here too: keep both when merging) |

## Steps
1. `time-limit.ts`:
   ```ts
   export const TIME_LIMIT_OPTIONS = [0, 15, 30, 45, 60] as const; // 0 = no limit
   export const timeLimitKey = (childId: string) => `dreamylearn.timeLimit.${childId}`;
   export function parseTimeLimit(raw: string | null): number // only values in the options list, else 0
   export function getTimeLimitMinutes(childId: string): number // localStorage in try/catch, else 0
   export function setTimeLimitMinutes(childId: string, minutes: number): void // ignores values not in the options and storage errors
   export function isTimeUp(playedSeconds: number, limitMinutes: number): boolean // limitMinutes > 0 && playedSeconds >= limitMinutes * 60
   ```
2. `time-up.ts`: `getActiveChildId()` from `../progress/active-child`; if it equals `LOCAL_CHILD_ID` (`../progress/progress-types`) return `false`; else `isTimeUp(loadDailyPlay(childId).seconds, getTimeLimitMinutes(childId))` with `loadDailyPlay` from `../daily-play`. Any thrown error returns `false` (never block play because of a storage problem).
3. `use-time-up-redirect.ts`: `useEffect` once: `void isTimeUpNow().then((up) => { if (up) navigate('/time-up', { replace: true }); })`. Guard against running after unmount.
4. `TimeUpScreen.tsx`: `ScreenFrame` with `TopBar` (no back), `ArtPlaceholder` (label `t('timeUp.nunuLabel')`, same size as the break screen), `<h2>` `t('timeUp.title')`, `<p>` `t('timeUp.message')`, one primary `Button size="lg" icon="🏠"` `t('timeUp.home')` navigating to `/`. Strings already exist in `en.json` and `vi.json`. Do not edit locale files.
5. `LessonRun.tsx`: the Next button currently does `dispatch({ type: 'next' })`. Change its `onClick` to a function `goNext`: if `state.activityIndex < pack.activities.length - 1` and `persistProgress` is true, `void isTimeUpNow().then((up) => (up ? navigate('/time-up') : dispatch({ type: 'next' })))`; otherwise `dispatch({ type: 'next' })` immediately. Nothing else in the file changes.
6. Add `useTimeUpRedirect();` as the first line of the component body in `LessonPlayerScreen`, `WorldMapScreen` and `IslandScreen` (import from `../time-limit`). M6-02 also edits `WorldMapScreen.tsx` (different lines): keep both when merging.
7. Route: `{ path: '/time-up', lazy: async () => { const { TimeUpScreen } = await import('../features/time-limit/TimeUpScreen'); return { Component: TimeUpScreen }; } }` before the `*` route.

## Tests to write (don't run; gate M6-TB runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `time-limit/time-limit.test.ts` | `parsesOnlyKnownOptions` | `'30'` gives 30; `'25'`, `'abc'`, `null` give 0 |
| | `isTimeUpNeedsALimit` | limit 0 is never up; 30 minutes is up at 1800 s, not at 1799 s |
| | `storesPerChild` | two children keep their own limits |
| `time-limit/time-up.test.ts` | `localChildIsNeverLimited` | active child `LOCAL_CHILD_ID` gives false even with a stored limit |
| | `isTrueWhenPlayedPastTheLimit` | mock `../progress/active-child` and set both localStorage values |
| `time-limit/TimeUpScreen.test.tsx` | `showsTitleAndHomeButton` | render with the router and i18n test setup used by other screen tests (copy from `welcome/WelcomeScreen.test.tsx`); title and a "Home" button exist |
| `lesson-player/LessonRun.test.tsx` | `goesToTimeUpScreenOnNextWhenTimeIsUp` | mock `../time-limit` so `isTimeUpNow` resolves true; answer the first of several activities; click Next; the router location is `/time-up` |
| | `finishesTheLessonEvenWhenTimeIsUp` | on the last activity, Next still finishes (completion view shown) |
| | existing tests | the Next click is now followed by an async check: use `await user.click(...)` and `findBy…` where a test asserts after Next |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The settings control (M6-03), blocking mid-activity, countdown or warning banners, limits for the local (not signed-in) child.

## Report (filled in by the sub-agent)
- **Summary:** Added the daily time limit check (`features/time-limit/`). Next in a lesson checks the limit (not on the last activity); map, island and lesson screens redirect to `/time-up` when the limit is reached. The new `TimeUpScreen` is a lazy route.
- **Files changed:** `apps/kids/src/features/time-limit/` (time-limit.ts, time-up.ts, use-time-up-redirect.ts, TimeUpScreen.tsx, index.ts, and tests time-limit.test.ts, time-up.test.ts, TimeUpScreen.test.tsx); `features/lesson-player/LessonRun.tsx` (goNext), `LessonRun.test.tsx` (mock of `../time-limit`, two new tests, renderRun now returns the router and takes an optional pack); `LessonPlayerScreen.tsx`, `world-map/WorldMapScreen.tsx`, `island/IslandScreen.tsx` (one hook line each); `app/routes.tsx` (`/time-up` route before `*`).
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing react-refresh warning in `features/activities/shared/ItemPicture.tsx`, not in owns); `pnpm format:check` exit 0. Tests not run (gate M6-TB).
- **Deviations from the card:** Worktree was fast-forwarded to `milestone/m6` (717849a) before work, since the card and its base live there. Ran `pnpm install --frozen-lockfile` in the worktree (lockfile unchanged). Applied `eslint --fix` and `prettier --write` to owned files only (import sort in LessonPlayerScreen.tsx, export sort in time-limit/index.ts, formatting of the test files). `useTimeUpRedirect` uses `[navigate]` as the effect dependency instead of an empty array, to satisfy exhaustive-deps; the check still runs once per mount in practice.
- **Notes for the next agent:** LessonPlayerScreen.tsx, WorldMapScreen.tsx and routes.tsx are also edited by M6-02 and M6-17; keep both sides when merging. The Next redirect uses plain `navigate` (push), while the mount redirect uses replace, as the card specifies.
