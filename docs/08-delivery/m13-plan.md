---
category: delivery
title: "M13 plan: lively lessons (scenes and Nunu), then the scene maker"
status: decided
updated: 2026-12-23
related:
  - 02-brand/mascot-nunu.md
  - 02-brand/color-and-eye-comfort.md
  - 02-brand/ux-ui-guidelines.md
  - 03-content/lesson-pack-format.md
  - 08-delivery/roadmap-tasks.md
---

# M13 plan: lively lessons (scenes and Nunu), then the scene maker

**Approved on 2026-12-23.** The look and the amount of movement were agreed on 2026-12-23 with the [prototype](../02-brand/scene-prototype/index.html), whose exact values are now in the cards ([map](#from-the-prototype-to-the-app)).

## Goal
Every lesson looks the same today: a cream page and three Nunu poses. After this work each island has its own scene, Nunu acts to fit the activity, and the user can make and change scenes in the Studio without touching code.

## Three milestones
The [Art corner and the learning record](m14-plan.md) (M14) are built between the first and the second, as the user decided.

| | Result | Planned as |
|---|---|---|
| **M13 Lively lessons** | Forest on Language Island, underwater on Math Island; outfits; 10 new Nunu poses. Scenes are files in the repo | Full cards, below |
| **M15 Scene maker** | The Studio makes, edits, publishes and reuses scenes; four more themes | [Full cards](m15-plan.md) |
| **M16 AI access** | Design scenes and everything else with Claude, Codex or other AI tools, as drafts | [Full cards](m16-plan.md) |

Each is useful alone. M13 comes first because the editor needs a finished scene format and player to edit for.

## Already decided by the user
| Topic | Decision |
|---|---|
| Character | Nunu in every scene, with a changeable head or face item, scarf and backpack |
| Movement | Still while the child thinks; everything moves for about 4 seconds after a right answer |
| Scenes | Forest for Language, underwater for Math |
| Calmness | The scenery of the prototype is calm enough |
| Who | Only the user, in the Studio, makes scenes and chooses outfits. Not children, not teachers |
| Nunu | More poses, expressions and variations, to suit different activities |

## How a scene works
A scene is data, never code: a background picture, Nunu's outfit, up to 6 friends (picture, place, size, turn, movement) and the cheer: petals or bubbles, and optionally a picture that crosses the screen. Movements come from a fixed list, so a new scene needs no code, but a new *kind* of movement does.

**Which scene is shown:** the lesson's own scene, else the island's, else the plain screen of today. The catalog holds this choice, so changing a scene never means publishing lessons again. A scene that is missing or broken gives the plain screen; it never stops a lesson.

## Nunu's poses
Seven exist: wave, point, clap, think, thumb, sleep, stand. Ten are new. The face is part of each picture, so every pose brings its own expression.

| New pose | Expression | Used when |
|---|---|---|
| `listen`: paw behind the ear | Curious | Thinking, listen-and-pick |
| `look`: magnifying glass | Focused | Thinking, tap-choice |
| `count`: counting on the fingers | Concentrating | Thinking, count-objects |
| `carry`: holding a small box | Eager | Thinking, drag-match |
| `arrange`: holding two wooden blocks | Wondering | Thinking, sequence |
| `jump`: both arms up, off the ground | Overjoyed | Right answer |
| `dance`: one leg up, arms out | Playful | Right answer |
| `proud`: paws on the hips | Proud | Right answer |
| `heart`: both paws on the heart | Caring | Wrong answer |
| `idea`: one finger up | Bright, encouraging | Wrong answer with a hint |

- **Right answer:** clap, jump, dance and proud take turns; never the same one twice in a row.
- **Wrong answer:** thumb and heart take turns; `idea` when the hint appears. Never a sad or disappointed face.
- A pose that has no picture yet falls back to think, clap or thumb, so pictures can arrive one by one.
- Not included: faces swapped on one body, blinking while the child thinks (it must be still), and frame-by-frame animation.

## From the prototype to the app
| In the prototype | In the app | Card |
|---|---|---|
| `SCENES`: background, outfit, friends, cheer | `scene.json` with the same places, measured from the ground up | M13-03, M13-05 |
| `SCARF`, `BAG` colors, `POSE` eye positions, `clothes()` crown and mask | `nunu-outfit/`, unchanged values | M13-04 |
| `paint()` tinting on a canvas | `tint-layer.ts` | M13-04 |
| Scarf outlines of three poses (were only in a throwaway script) | `nunu-outlines.json`; saved in the card | M13-04 |
| `SCENERY` drawings | Temporary backgrounds, then your watercolors | M13-05, M13-08 |
| Card, Nunu and friend layout, computer and phone | `LessonFrame` with a scene | M13-06 |
| `CHEER` petals, bubbles, crossing fish; movements `jump`, `hopfar`, `swim`, `crawl` | `SceneCheer`, `index.css`, same timing | M13-06 |
| Scene, outfit and screen switches | The Studio's scene editor | M15 |

**The prototype was updated to the finished app on 2026-12-24** (backgrounds, movement, phone held sideways). It takes the backgrounds from `content/scenes/`, so the final art appears in it by itself.

**Three things differ from the first prototype:**
1. Trees and seaweed do not sway: a painted background is one picture. Nunu, the friends, petals, bubbles and crossing fish still move. If it feels too little in the M13-06 check, swaying plants are added as separate pictures.
2. The prototype shows one short counting question. Real lessons can need more height, so the card may grow and Nunu shrink.
3. The crossing fish is named in the scene's data, so other scenes can use a bird or a comet.

## Rules that change
Approved with this plan and written into the topic docs on 2026-12-23.

| Today | New |
|---|---|
| Lesson screens never have background art ([color](../02-brand/color-and-eye-comfort.md#rules)) | A calm scene is allowed. Question, objects and answers always sit on one plain card |
| Celebrations last up to 2 s, only at lesson end and rewards ([UX](../02-brand/ux-ui-guidelines.md)) | A right answer may be celebrated for about 4 s. It never covers the card and never delays Next |
| No looping movement on lesson screens | Stays. Reduced motion still switches all of it off |
| One fixed outfit per island, such as a builder helmet for Math ([mascot](../02-brand/mascot-nunu.md#outfit-per-island)) | The outfit belongs to the scene. The old table becomes a list of ideas |

## Limits that protect slow devices
| What | Limit |
|---|---|
| First-screen code | ≤ 150 KB as today (135.99 KB now); scenes load only with a lesson |
| One scene, all pictures | ≤ 200 KB |
| One Nunu pose with its layers | ≤ 35 KB; only the poses a lesson needs are fetched before it starts |
| Moving parts at once | ≤ 30, position, rotation and opacity only |

## Not in these milestones
Children dressing Nunu; teachers making scenes; tapping things in the scenery during a question; answers placed inside the scenery; sounds of the scene; whole-body costumes such as a space suit (each needs all poses drawn again); AI-made pictures inside the Studio; scenes on the map, island and lesson-end screens.

## M13: order of work
| Wave | Cards |
|---|---|
| 1 | M13-00 your approval |
| 2 | M13-01 ten Nunu poses (you) · M13-02 backgrounds and friends (you) · M13-03 scene format |
| 3 | M13-04 Nunu's wardrobe · M13-05 scene files and loading |
| 4 | M13-06 scene on the lesson screen |
| 5 | M13-07 the right pose at the right moment |
| 6 | M13-TA gate |
| 7 | M13-08 final pictures in place |
| 8–9 | M13-09 security review · M13-10 milestone review |

**Pictures do not hold up the code:** it is built and tested with the prototype's drawings and today's poses. Only M13-08 waits for the final art.

## M15 and M16: outline
The design is in its own document: [scene maker and AI scenes](../01-product/scene-maker-spec.md). M15 has a [full plan](m15-plan.md); so has [M16](m16-plan.md), which opens every feature to AI tools.

## Risks and open points
| Risk | Answer |
|---|---|
| **Ten new pictures of Nunu that all look like the same Nunu.** The hardest part | One character sheet with the approved one as reference; checked pose by pose. Missing ones fall back |
| Scarf and backpack are cut out of each picture partly by hand | Done once per pose; the method worked on three poses in the prototype |
| Scenery distracts some children | Paler background behind the card if needed; watched in the pilot. Without a scene the plain screen is still there |
| The app keeps at most 80 art files offline; new poses and layers would push out others | Raised to 120 in M13-04 |
| Slow tablets stutter | Limits above; checked on a real device by the user |
| The Studio's own catalog does not know scenes until M15 | Until then only the packs built from files show scenes; nothing breaks |
| AI provider and cost | Open question 7; blocks only M17 |

M13 does not depend on the lawyer, accounts or deployment. The pilot can start with or without it. No new personal data is collected; time and answers per lesson are planned in [M14](m14-plan.md).

## New texts
None for children: scenery and friends are decoration, and Nunu's existing labels stay. Studio texts, EN and VI, come with the M15 plan.
