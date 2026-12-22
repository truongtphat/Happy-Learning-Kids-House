---
category: delivery
title: "M9-01 Welcome: text first, art after it"
status: in-progress
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-01
milestone: M9
feature: M9-FA
type: build
wave: 1
depends_on: [M8-09]
model: main
owns: [apps/kids/src/features/welcome/, apps/kids/src/locales/]
---

# M9-01 Welcome: text first, art after it

## Goal
The first screen says "adventure", and still opens within 3 s on slow 3G.

## Changes
| Part | Change |
|---|---|
| `WelcomeScreen` | World map fills the screen; waving Nunu stands behind a plain card with the title, the subtitle and one large Start button. Look: the prototype's welcome screen |
| Corner, top right | Grown-ups and the language switch as small secondary buttons, ≥ 56 px |
| Loading order | Text and Start are shown first on the plain background color. The map and Nunu are requested only after the first paint, so they never compete with the app's code |
| `en.json`, `vi.json` | **All new M9 texts are added here**, so no other M9 card edits these files |

## New texts (Vietnamese approved by the user on 2026-12-22)
| Key | English | Vietnamese |
|---|---|---|
| `map.nextUp` | Next | Tiếp theo |
| `map.soonMessage` | Nunu is still building this island! | Nunu vẫn đang xây hòn đảo này! |
| `map.stickers` | Stickers | Hình dán |
| `rewards.toGo` | {{count}} more to go | Còn {{count}} bài nữa |
| `rewards.toGoStars` | Get 3 stars in one lesson | Đạt 3 sao trong một bài |
| `completion.newSticker` | New sticker! | Hình dán mới! |

Texts that are no longer used (`map.artLabel`, `rewards.open`, `rewards.locked`, `rewards.syncNote`) are removed by M9-TA, after the last card that uses them.

## Rules
- No new library. The welcome screen is in the first download, so it stays small.
- Offline: the map and Nunu come from the art cache; without them the screen still works.

## Tests to write
| Test file | Asserts |
|---|---|
| `WelcomeScreen.test.tsx` | existing tests stay; text and Start are there before any picture; the pictures are decorative or named once |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
_Filled in when the card is done._
