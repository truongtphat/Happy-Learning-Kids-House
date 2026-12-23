---
category: delivery
title: "M12-03 Kids refactor: one path screen for islands and paths"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
id: M12-03
milestone: M12
feature: M12-FB
type: build
wave: 2
depends_on: [M12-00]
model: main
owns: [apps/kids/src/features/island/]
---

# M12-03 Kids refactor: one path screen for islands and paths

## Goal
The picture, header, stones and bottom bar of the island can show any list of lessons. **Nothing changes for the child.**

## Files
| File | Change |
|---|---|
| `features/island/PathScreen.tsx` (new) | The layout from `IslandScreen`: art, title, stars, optional switch, `LessonPath`, `NextLessonBar`. Props only, no loading |
| `features/island/IslandScreen.tsx` | Loads and decides; draws with `PathScreen` |
| `features/island/LessonPath.tsx` | Takes `levels` instead of a whole island |

## Rules
Follow the `safe-refactor` skill: existing tests stay as they are and pass before and after.

## Tests to write
| Test file | Asserts |
|---|---|
| `IslandScreen.test.tsx` | only if a case is missing: two paths, not found, all finished |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0 · `pnpm --filter kids test` → all pass (needed for a refactor)

## Out of scope
Any new behavior or text.

## Report

Done 2026-12-23. `PathScreen` draws, `IslandScreen` loads and decides. All 434 existing kids tests passed unchanged; one case added (all lessons finished). `PathScreen` takes `levels` as undefined while it is not yet known which path to show.
