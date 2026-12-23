---
category: delivery
title: "M9-04 Sticker album, and a new sticker at the lesson end"
status: done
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

## Decision (approved by the user on 2026-12-22)
Today only the server gives stickers, so a child sees them after the next sync. **New:** the app applies the same four rules to the progress on the device and shows the sticker at once. The server keeps applying its own rules at sync. Both lists are joined and nothing is ever taken back, as today.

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
Done 2026-12-22. A new sticker appears at the lesson end, also offline; the album shows Nunu stickers and pale shadows with what is still missing.

- **How:** `complete-lesson.ts` reads the progress before saving the lesson and compares it with the progress after it. The album joins the device's rules with the server's list. Nothing extra is stored, so `run-sync.ts` did not need a change.
- **Checked in the browser** in EN and VI by playing a first lesson with 3 stars (two stickers at once): the lesson end fits without scrolling at 375×667, 390×844, 820×1180, 1180×820 and 1366×768. On a phone held sideways (667×375) it scrolls 93 px. The album scrolls down on phones.
- **Tests:** unit 405, e2e journeys, access and axe 87, server sticker rules 4. Kids JS 132.4 kB, first visit on simulated 3G 2.45 s.
- **Outside `owns`:** `LessonRun.tsx` with its test, `index.css` (white sticker edge), a comment in `RewardRulesTests.cs`, the rewards section of the M6 spec.
