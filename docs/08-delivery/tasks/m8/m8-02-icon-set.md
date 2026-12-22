---
category: delivery
title: "M8-02 SVG icons instead of emoji and text signs"
status: in-progress
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-02
milestone: M8
feature: M8-FA
type: build
wave: 1
depends_on: []
model: main
owns: [packages/ui/src/components/Icon/, packages/ui/src/components/Button/, packages/ui/src/components/TopBar/]
---

# M8-02 SVG icons instead of emoji and text signs

## Goal
The same clear icons on every device. Emoji and signs such as `⌂` look different on each system.

## Files
| File | Purpose |
|---|---|
| `packages/ui/src/components/Icon/Icon.tsx` | `Icon({ name, size = 24 })`, inline SVG, `currentColor`, always `aria-hidden` |
| `packages/ui/src/components/Icon/icon-paths.ts` | Paths for the names below |
| `Button`, `TopBar`, and every `icon="…"` in `apps/kids` and `apps/admin` | Use `<Icon>` |

Names: `play back next check again sound map sprout adult star close`. Drawings: the `PATHS` list in the prototype's `shared.js` (made for this project). The Studio's own icons come in M10.

## Rules
- Lesson content symbols (`🍎` in `symbol`) are content, not icons: do not touch them.
- Accessible names of buttons must not change, so existing tests keep working.

## Tests to write
| Test file | Asserts |
|---|---|
| `Icon.test.tsx` | draws the named icon; hidden from screen readers |
| `Button.test.tsx` | the button's name is only its text when it has an icon |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
_Filled in when the card is done._
