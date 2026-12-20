---
category: delivery
title: "M6-02 Rewards page (stickers and stars)"
status: in-progress
updated: 2026-12-20
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-02
milestone: M6
feature: M6-FB
type: build
wave: 5
depends_on: [M6-13]
model: haiku
owns: [apps/kids/src/features/rewards/, apps/kids/src/features/sync/run-sync.ts, apps/kids/src/features/sync/run-sync.test.ts, apps/kids/src/features/world-map/WorldMapScreen.tsx, apps/kids/src/features/world-map/WorldMapScreen.test.tsx, apps/kids/src/app/routes.tsx]
---

# M6-02 Rewards page (stickers and stars)

## Goal
The child sees the four milestone stickers ([spec](../../../01-product/m6-parent-area-spec.md#rewards-star-milestones-and-stickers)) and the stars so far, offline. The sync response already lists earned rewards; the app stores them on the device and the page reads them. The sticker pictures are user art (M6-14): until the files exist the page shows a star instead. No streaks, no counters that go down, no comparison.

## Files
| File | Purpose |
|---|---|
| `features/rewards/rewards.ts` | `REWARD_SLUGS`, `stickerSrc(slug)` |
| `features/rewards/reward-store.ts` | `getEarnedRewards(childId)`, `saveEarnedRewards(childId, rewards)` over the Dexie `settings` table |
| `features/rewards/RewardsScreen.tsx` | the page for the active child |
| `features/rewards/index.ts` | exports `saveEarnedRewards`, `RewardsScreen` is lazy-loaded by the route, not exported here |
| `features/sync/run-sync.ts` | `applySyncResponse` also calls `saveEarnedRewards(childId, response.rewards)` |
| `features/world-map/WorldMapScreen.tsx` | a "My stickers" button in the top bar |
| `app/routes.tsx` | lazy route `/rewards` (M6-16 adds `/time-up` here too: keep both when merging) |

## Steps
1. `rewards.ts`: `export const REWARD_SLUGS = ['first-lesson', 'five-lessons', 'ten-lessons', 'three-stars'] as const;` `export type RewardSlug = (typeof REWARD_SLUGS)[number];` `export const stickerSrc = (slug: RewardSlug) => `/art/stickers/${slug}.webp`;`
2. `reward-store.ts`: use `getSetting` and `setSetting` from `../progress/progress-store`. Key `rewards:${childId}`, value a JSON array of slugs. `getEarnedRewards` returns `string[]` (bad or missing value gives `[]`). `saveEarnedRewards(childId, rewards: { rewardSlug: string }[])` writes the **union** of the stored slugs and the new ones (rewards are never taken back), without duplicates, in a stable order.
3. `run-sync.ts`: in `applySyncResponse`, after the cursor is saved, `await saveEarnedRewards(childId, response.rewards);` (import from `../rewards`).
4. `RewardsScreen.tsx`: `ScreenFrame` + `TopBar` (title `t('rewards.title')`, back to `/map` with `t('nav.back')`). It loads `getActiveChildId()` then `getEarnedRewards(childId)`. Total stars = sum of `bestStars` of the active child's rows from `useLessonProgress()` (read `progress/use-lesson-progress.ts` for the shape; rows are already for the active child). Show `t('rewards.totalStars', { count })`. Then a grid of the four slugs: each card has the picture (`<img src={stickerSrc(slug)} alt="">`, `onError` swaps to a ⭐ text placeholder, state per card), the name `t(`rewards.names.${slug}`)`, and a status line: earned shows `t('rewards.earned')`; not earned shows `t('rewards.locked')` and the card is dimmed (`opacity-60`, still readable). When no sticker is earned, also show `t('rewards.empty')`. Last line: `t('rewards.syncNote')`. All strings exist; do not edit locale files. Cards are not buttons (nothing to tap), so no tap-target rule applies.
5. `WorldMapScreen.tsx`: `TopBar` gets `end={<Button variant="ghost" icon="⭐" onClick={() => navigate('/rewards')}>{t('rewards.open')}</Button>}`. M6-16 edits the same file (one hook line): keep both when merging.
6. Route `/rewards` (lazy import of `RewardsScreen` from `../features/rewards/RewardsScreen`) before the `*` route.

## Tests to write (don't run; gate M6-TB runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `rewards/reward-store.test.ts` | `unionsAndNeverRemoves` | save `['a']` then `['b']` gives `['a','b']`; saving `[]` keeps both (use `fake-indexeddb/auto` like `progress/progress-store.test.ts`) |
| | `badValueReadsEmpty` | a non-JSON stored value gives `[]` |
| `rewards/RewardsScreen.test.tsx` | `showsEarnedAndLockedStickers` | with `first-lesson` stored, one card says Earned and three say "Keep playing…" |
| | `showsEmptyMessageWithoutRewards` | the empty message is visible |
| | `fallsBackToAStarWhenThePictureIsMissing` | fire `error` on an `img`; a ⭐ appears |
| `sync/run-sync.test.ts` | `storesRewardsFromTheResponse` | a response with `rewards: [{ rewardSlug: 'first-lesson', earnedAt: … }]` leaves `first-lesson` in `getEarnedRewards(childId)` |
| `world-map/WorldMapScreen.test.tsx` | `hasAStickersButton` | clicking it navigates to `/rewards` |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The sticker artwork (M6-14, the user), earning stickers on the device before sync, sounds or animations, showing rewards in the parent area.

## Report (filled in by the sub-agent)
- **Summary:** Added the rewards page at `/rewards` (four sticker cards with earned/locked state, total stars, empty message). Earned rewards from the sync response are stored per child in the Dexie `settings` table as a union (never removed). "My stickers" button added to the world map top bar. Tests written, not run.
- **Files changed:** `apps/kids/src/features/rewards/` (rewards.ts, reward-store.ts, RewardsScreen.tsx, index.ts, reward-store.test.ts, RewardsScreen.test.tsx); `apps/kids/src/features/sync/run-sync.ts` + `run-sync.test.ts`; `apps/kids/src/features/world-map/WorldMapScreen.tsx` + `.test.tsx`; `apps/kids/src/app/routes.tsx`.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing react-refresh warning in `activities/shared/ItemPicture.tsx`, not touched); `pnpm format:check` exit 0.
- **Deviations from the card:** `eslint --fix` sorted imports in `RewardsScreen.tsx` and `run-sync.test.ts`; `prettier --write` formatted `RewardsScreen.test.tsx`. The `rewards.loadError` locale key is unused: the card did not ask for an error state on the page.
- **Notes for the next agent:** `RewardsScreen` treats a failed read as "no stickers" (silent catch), so the empty message shows on error. Sticker pictures (M6-14) are not present yet, so the ⭐ fallback is what displays today.
