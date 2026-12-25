---
category: delivery
title: "M15-11 Studio: checks and publishing"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-11
milestone: M15
feature: M15-FC
type: build
wave: 7
depends_on: [M15-09]
model: main
owns: [apps/admin/src/features/scenes/editor/publish/, apps/admin/src/features/scenes/editor/SceneEditorScreen.tsx]
---

# M15-11 Studio: checks and publishing

## Goal
Nothing broken reaches a child, and every earlier version can come back.

## Files
`publish/scene-checks.ts` (pure), `PublishDialog.tsx`, `VersionList.tsx`.

## Checks
| Check | Kind | English | Tiếng Việt |
|---|---|---|---|
| Both names | Error | Give the scene a name in both languages. | Hãy đặt tên cảnh bằng cả hai ngôn ngữ. |
| Background | Error | Choose a background. | Hãy chọn nền. |
| Pictures found | Error | {{name}} is missing. Choose another picture. | Thiếu {{name}}. Hãy chọn hình khác. |
| Size ≤ 200 KB | Error | The pictures are too large together: {{size}} of 200 KB. | Tổng dung lượng hình quá lớn: {{size}}/200 KB. |
| Fully outside the screen | Error | {{name}} is outside the picture on {{screen}}. | {{name}} nằm ngoài khung hình trên {{screen}}. |
| Fully behind the card | Error | {{name}} is hidden behind the question on {{screen}}. | {{name}} bị câu hỏi che hết trên {{screen}}. |
| Partly behind the card | Warning | {{name}} is partly behind the question on {{screen}}. | {{name}} bị câu hỏi che một phần trên {{screen}}. |
| Covers Nunu's face | Warning | {{name}} covers Nunu on {{screen}}. | {{name}} che Nunu trên {{screen}}. |
| More than two friends on phones | Error | Show at most two friends on phones. | Chỉ hiện tối đa hai bạn trên điện thoại. |
| No movement and no celebration | Warning | Nothing moves after a right answer. | Không có gì chuyển động khi trả lời đúng. |

## Rules
- The three screens are measured one after another in the frame, so the checks use real positions.
- A tap on a message chooses the object and the screen.
- The dialog shows all three screens as small pictures of the live frame, one at a time, and where the scene is used.
- Publishing: "Saved" first, then publish with the last `draftUpdatedAt`. A failure names the reason and changes nothing for children.
- **Earlier versions:** number and date; "Use this version again" puts it into the draft, as one undo step. It reaches children only after publishing.

## Tests to write
| Test file | Asserts |
|---|---|
| `scene-checks.test.ts` | each row of the table |
| `PublishDialog.test.tsx` | errors block, warnings do not; failure shown; conflict |
| `VersionList.test.tsx` | restore, then undo |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0.

## Report
Done 2026-12-25. `SceneEditor.tsx` now keeps only the page; saving, versions and publishing moved to `use-scene-document.ts`.
- Restoring and undoing is tested in `SceneEditorScreen.test.tsx`, because undo belongs to the editor and not to the list.
- **Found by measuring:** Nunu was dressed again at every step of a drag, because each message brings a new outfit object. The preview keeps an equal outfit now.
- **Dragging, 4× slower CPU, 10 s:** 99 % within 34 ms (limit 50 ms), measured without the graphics card. With it, Edge on this computer (Intel Iris Xe) sometimes pauses once for 0.1 to 0.5 s while painting. The pause is in the browser's graphics process, not in our code; worth a look on another computer.
- **New texts to read:** `scenes.publishing`.
