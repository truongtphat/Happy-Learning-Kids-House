---
category: delivery
title: "M9-04 Sticker album, and a new sticker at the lesson end"
status: todo
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-04
milestone: M9
feature: M9-FA
type: build
wave: 3
depends_on: [M9-02]
model: main
owns: [apps/kids/src/features/rewards/, apps/kids/src/features/lesson-player/completion/, apps/kids/src/features/sync/run-sync.ts]
---

# M9-04 Sticker album, and a new sticker at the lesson end

## Goal
Stickers are worth looking forward to, and a new one appears the moment it is earned, also offline.

## Decision this card needs (approved together with the M9 plan)
Today only the server gives stickers, so a child sees them after the next sync. **Proposal:** the app applies the same four rules to the progress on the device and shows the sticker at once. The server keeps applying its own rules at sync. Both lists are joined and nothing is ever taken back, as today.

## Changes
| Part | Change |
|---|---|
| `reward-rules.ts` (new) | Pure function with the four rules of `RewardRules.cs`: 1, 5 and 10 finished lessons, and 3 stars in one lesson |
| `rewards.ts` | Pose for each sticker: first lesson = wave, three stars = clap, five = thumb, ten = point |
| `RewardsScreen` | Large Nunu stickers with a white edge; the ones to come are pale shadows with "2 more to go". The sync note is removed |
| `CompletionView` | "New sticker!" with its picture above the buttons. If two are earned at once, both are shown |

## Rules
- The sample lessons without an account record nothing and show no sticker.
- Compare before and after saving the lesson, so a sticker is announced once. Replaying a lesson does not announce it again.
- The end screen never waits for this: if the check fails, it is shown without a sticker.
- `CompletionView` must still fit 375×667 without scrolling.

## Tests to write
| Test file | Asserts |
|---|---|
| `reward-rules.test.ts` | the same cases as `RewardRulesTests.cs`, with a comment in both files pointing to the other |
| `RewardsScreen.test.tsx` | earned, to come with the right number, everything earned |
| `completion` tests | new sticker shown once; none in a sample lesson; two at once |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
_Filled in when the card is done._
