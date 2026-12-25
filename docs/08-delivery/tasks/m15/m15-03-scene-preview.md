---
category: delivery
title: "M15-03 Kids: scene preview for the editor"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-03
milestone: M15
feature: M15-FB
type: build
wave: 2
depends_on: [M15-00]
model: main
owns: [apps/kids/src/features/preview/, apps/kids/src/features/scene/, apps/kids/src/features/lesson-player/]
---

# M15-03 Kids: scene preview for the editor

## Goal
The kids app can show a scene sent by the Studio, change it live, and say where things are.

## Messages
| Direction | Message |
|---|---|
| Studio → kids | `preview-scene` `{ scene, pictures?, moment: 'thinking' \| 'right' \| 'wrong', language }` |
| Kids → Studio | `preview-ready` (exists) |
| Kids → Studio | `preview-layout` `{ playArea, card, nunu }`, rectangles in px of its own window, after each change of size |

`pictures` holds only files not sent before; the kids side keeps them by name until it closes.

## Files
| File | Purpose |
|---|---|
| `preview/use-preview-scene.ts`, `ScenePreview.tsx` | receives, checks and shows |
| `preview/sample-lesson.ts` | one counting question ("How many flowers?", as in the prototype) in both languages |
| `preview/PreviewScreen.tsx` | chooses lesson, coloring picture or scene by the message |
| `scene/`, `lesson-player/LessonFrame.tsx` | picture addresses from outside; `data-play-area`, `data-lesson-card` |

## Rules
- Same trust check as today: only the Studio's address and only the window that opened or contains it.
- A scene is checked with a **draft** version of the schema (background may be missing). A broken one is ignored and the last good one stays.
- A new scene does not restart the page: objects move without flicker. `right` plays the celebration once; the same moment again plays it again.
- Answers cannot be tapped here. Nothing is stored or counted.
- Lesson preview with a scene: when the Studio sends one along with a lesson, it is shown.

## Tests to write
| Test file | Asserts |
|---|---|
| `use-preview-scene.test.ts` | other address or window ignored; broken scene ignored; picture kept for later messages |
| `ScenePreview.test.tsx` | layout reported after a size change; moments; nothing stored |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `pnpm --filter kids build` and `size` → ≤ 150 KB.

## Report
Done 2026-12-25. 761 kids tests and 25 browser tests (scenes, embedding, preview; phone, tablet, desktop, in Edge) pass. First screen 139 of 150 KB. Looked at by eye on all three sizes.
- **`moment` is optional in the message.** With it, the moment is shown, and `right` cheers once more. Without it, only the scene changes; otherwise every step of dragging would cheer again. The Studio (M15-08) sends `moment` only when a button is pressed.
- **Upright tablets use the place for phones** (as in lessons since M13: the card is above Nunu). The Studio must decide by the measured layout, not by the name of the size: when the card is above Nunu, dragging changes `phonePlace`.
- `card` in `preview-layout` is the visible card, not the space kept for it.
- A friend behind the card is hidden on phones while it is moved, as the child would see it.
- Limits: 60 pictures, 1 MB each. The rest is ignored.
- `LessonTopBar` and `QuestionTitle` are taken out of `LessonRun`, because the sample question shows the same.
- The browser tests share a small stand-in for the Studio (`e2e/studio-stand-in.mjs`): Edge blocks a frame in a page that a test only fakes.
