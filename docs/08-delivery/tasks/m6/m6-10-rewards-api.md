---
category: delivery
title: "M6-10 Reward catalog and milestone rules"
status: in-progress
updated: 2026-12-18
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-10
milestone: M6
feature: M6-FA
type: build
wave: 2
depends_on: [M6-09]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Rewards/, api/src/DreamyLearn.Api/Features/Sync/SyncEndpoints.cs, api/src/DreamyLearn.Api/Data/Migrations/, api/tests/DreamyLearn.Api.Tests/Rewards/, api/tests/DreamyLearn.Api.Tests/Integration/RewardTests.cs]
---

# M6-10 Reward catalog and milestone rules

## Goal
The four stickers of the [M6 spec](../../../01-product/m6-parent-area-spec.md#rewards-star-milestones-and-stickers) exist as `reward` rows and are granted to a child during `/sync`. The sync response already carries `ChildRewardDto(RewardSlug, EarnedAt)`: check `BuildResponseAsync` returns them and change nothing there if it does.

## Files
| File | Purpose |
|---|---|
| `Features/Rewards/RewardRules.cs` | pure `Earned(int completedLessons, int maxBestStars)` returns the slugs earned |
| `Features/Rewards/RewardGranter.cs` | `GrantAsync(DreamyLearnDbContext db, Guid childId, DateTimeOffset now, CancellationToken)`: reads the child's `lesson_progress`, calls `RewardRules.Earned`, inserts missing `child_reward` rows |
| `Data/Migrations/` | generated: `dotnet ef migrations add SeedRewards --project api/src/DreamyLearn.Api`, then add the four `migrationBuilder.InsertData` rows below to `Up` (and matching `DeleteData` to `Down`) |
| `Features/Sync/SyncEndpoints.cs` | call `RewardGranter.GrantAsync` after the merge and before the response is built; same `SaveChangesAsync` retry path |
| tests | see below |

## Steps
1. Rules: `first-lesson` when `completedLessons >= 1`; `five-lessons` when `>= 5`; `ten-lessons` when `>= 10`; `three-stars` when `maxBestStars >= 3`. `completedLessons` = rows of `lesson_progress` with `CompletedAt != null`; `maxBestStars` = max `BestStars` (0 when none).
2. Migration seed (`reward` table: `id`, `slug`, `name_json` jsonb, `image`). Fixed ids so tests can refer to them:

| Id | Slug | `name_json` | Image |
|---|---|---|---|
| `6d1f8a10-0001-4a2b-9c3d-000000000001` | `first-lesson` | `{"en":"First lesson","vi":"Bài học đầu tiên"}` | `first-lesson.webp` |
| `6d1f8a10-0002-4a2b-9c3d-000000000002` | `five-lessons` | `{"en":"Five lessons","vi":"Năm bài học"}` | `five-lessons.webp` |
| `6d1f8a10-0003-4a2b-9c3d-000000000003` | `ten-lessons` | `{"en":"Ten lessons","vi":"Mười bài học"}` | `ten-lessons.webp` |
| `6d1f8a10-0004-4a2b-9c3d-000000000004` | `three-stars` | `{"en":"Three stars","vi":"Ba ngôi sao"}` | `three-stars.webp` |

   Vietnamese names are machine text: add `// TODO(review-vi)` above the insert.
3. `GrantAsync` is idempotent: it never inserts a `(child, reward)` pair twice and never deletes. It runs even when the request had no events (a retry may find rewards due).
4. Do not touch `SyncContracts.cs`.

## Tests to write (don't run; gate M6-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `Rewards/RewardRulesTests.cs` | `NothingBeforeFirstLesson` | `Earned(0, 0)` is empty |
| | `FirstLessonAtOne` | `Earned(1, 1)` is `["first-lesson"]` |
| | `FiveAndTenAreCumulative` | `Earned(10, 2)` contains first, five and ten lessons, not three-stars |
| | `ThreeStarsNeedsThreeBestStars` | `Earned(1, 3)` contains `three-stars`; `Earned(1, 2)` does not |
| `Integration/RewardTests.cs` | `CompletingALessonGrantsFirstLesson` | sync a completed event → response `Rewards` has `first-lesson` |
| | `SecondSyncDoesNotDuplicate` | same events again → still one `first-lesson` row |
| | `RewardsAreNotRevoked` | rewards remain after later syncs |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The Rewards page and sticker art (M6-02, M6-14), any reward other than the four.

## Report (filled in by the sub-agent)
- **Summary:** Added `RewardRules` (pure rules) and `RewardGranter` (idempotent insert of missing `child_reward` rows), wired into `/sync` inside the existing save-and-retry block after the play-day upsert, and generated the `SeedRewards` migration with the four reward rows. Tests written, not run.
- **Files changed:** `api/src/DreamyLearn.Api/Features/Rewards/RewardRules.cs`, `Features/Rewards/RewardGranter.cs`, `Features/Sync/SyncEndpoints.cs`, `Data/Migrations/20261218050052_SeedRewards.cs` and `.Designer.cs`, `api/tests/DreamyLearn.Api.Tests/Rewards/RewardRulesTests.cs`, `api/tests/DreamyLearn.Api.Tests/Integration/RewardTests.cs`.
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx` 0 Warning(s), 0 Error(s). `dotnet format api/DreamyLearn.slnx --verify-no-changes` exit 0. `pnpm lint` exit 0 (1 pre-existing warning in apps). `pnpm format:check` exit 0.
- **Deviations from the card:** `GrantRewardsAsync` (in `SyncEndpoints.cs`) calls `RewardGranter.GrantAsync` then `SaveChangesAsync`, because `GrantAsync` only adds rows. `dotnet ef migrations add` also regenerated `DreamyLearnDbContextModelSnapshot.cs`, which was reverted (no model change). Working-copy files were normalised to LF to match `.editorconfig` (`end_of_line = lf`).
- **Notes for the next agent:** `RewardGranter.GrantAsync` runs on every sync, including syncs with no events. Migration uses fixed reward ids `6d1f8a10-000N-...`, so tests can refer to them. Vietnamese reward names are marked `TODO(review-vi)`.
