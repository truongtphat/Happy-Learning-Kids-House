---
category: product
title: "Scene maker and AI scenes in the Studio"
status: decided
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
  - 02-brand/mascot-nunu.md
  - 03-content/lesson-pack-format.md
---

# Scene maker and AI scenes in the Studio

**Nothing is built.** Planned as M15; AI help follows in M16 and M17. This is the design. M15 has a [full plan with cards](../08-delivery/m15-plan.md), to be compared with the finished scene format before it starts.

## Goal
The user makes a new lesson scene in the Studio without code: from nothing, from a template or from another scene. Later, from a description.

## Decided by the user
- Only the user, in the Studio, makes scenes and chooses Nunu's outfit.
- Nunu is in every scene. Everything is still while the child thinks and moves for about 4 seconds after a right answer.
- A scene is reusable: one scene for an island, or for single lessons.

## Scenes page
A card per scene with a small picture, its name, "Draft", "Published" or "Changed since publishing", and where it is used. Actions: new (blank, template, copy), edit, archive. A scene in use cannot be archived.

**Templates:** forest and underwater (from M13), space station, magical garden, farm, dinosaur island.

## Editor
| Area | What it does |
|---|---|
| Middle | The real kids app with a sample question, and handles laid over it. What you see is what the child gets |
| Switch above | Computer, tablet upright, phone. Places are set for wide and for phone screens |
| Left | Pictures from the library: search, upload, add |
| Right | The chosen object: size, turn, mirror, movement, order, "Hide on phones", remove. With nothing chosen: background, celebration, Nunu's outfit |
| Below | "Right answer", "Wrong answer", "Thinking": plays the moment |
| Top | Undo, redo, saved state, check, publish |

- **Moving objects:** drag to move, corner to resize, handle to turn. Works with mouse and touch. By keyboard: Tab chooses, arrows move by 1 % (Shift: 5 %), `+` and `-` resize, `[` and `]` change the order, Delete removes.
- Objects under the question card are shown with a dashed outline and a warning, because the child would not see them.
- Undo keeps 50 steps. A draft saves by itself; when two windows edit the same scene, the older one is told and nothing is overwritten.

**From the prototype:** its switches for scene, clothes, scarf, backpack and screen become the right side of the editor; "Check" becomes the play buttons.

## What can be chosen
Fixed lists, extended only by a code change: movements (`hop`, `swim`, `crawl`), celebrations (petals, bubbles; plus stars and leaves), head items (crown, mask; plus astronaut visor, flower wreath, straw hat, explorer hat, glasses, party hat), scarf and backpack colors. Everything else is free: background, pictures, places, sizes, number of friends up to 6.

"Nunu's thinking pose" can be changed for one activity of a lesson; without a choice the activity type decides.

## Data
Tables, addresses and rules are in the [M15 plan](../08-delivery/m15-plan.md#data) and its cards.

- The content is the format of [M13-03](../08-delivery/tasks/m13/m13-03-scene-schema.md), checked by the same rules on the server.
- **Publishing** writes the scene's files and then the catalog. Lessons are not published again. A published version never changes. An earlier version can be put back into the draft and published as a new one.
- The importer brings scenes from the repo into the database only when they do not exist there. After that the Studio is where they change.

## Checks before publishing
Both names · background present · all pictures together ≤ 200 KB · at most 30 moving parts · every object at least partly visible on wide screens · on phones no more than two friends, and none hidden behind the card · Nunu not covered. Errors stop publishing; warnings do not.

## AI scenes
- **M16:** Claude, Codex and other AI tools propose scenes through [AI access](ai-access-spec.md). The proposal uses our pictures and the fixed lists, passes the same checks, and opens in this editor as a draft.
- **M17:** the same inside the editor, from a description, with our own AI provider.

It is never published by itself. The AI never makes code, styles or addresses, and never receives data about children.

## Not included
Scenes by teachers or parents, children dressing Nunu, tapping things in the scenery, sounds, scenes on the map or reward screens, own movements drawn by hand, whole-body costumes.

## Still to decide
| Question | Suggestion |
|---|---|
| New themes at once or one by one? | One by one: each needs a background and two or three friends from you |
| May Nunu be moved? | No. Always on the ground at the left, so the question stays in the same place |
| AI provider and monthly limit | [Open question 7](open-questions.md); blocks only M17 |

## Risks
| Risk | Answer |
|---|---|
| The editor shows something else than the child's app | The editor shows the kids app itself, not a copy (M15-03) |
| Scenes get crowded | The limits above, and the sample question is always visible |
| AI layouts look random | It starts from the nearest template and changes it |
