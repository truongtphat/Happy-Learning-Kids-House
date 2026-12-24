---
category: delivery
title: "M15 plan: scene maker in the Studio"
status: decided
updated: 2026-12-25
related:
  - 01-product/scene-maker-spec.md
  - 08-delivery/m13-plan.md
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/data-model.md
---

# M15 plan: scene maker in the Studio

**Approved on 2026-12-23. Nothing is built; it starts after M14.** Written before M13, at the user's wish. M15-00 checks these cards against the real code; [what M14 left to use](#what-m13-and-m14-left-to-use) is known already.

## Goal
You make, change, publish and reuse lesson scenes in the Studio, without code ([design](../01-product/scene-maker-spec.md)). Six templates are ready: forest, underwater, space station, magical garden, farm, dinosaur island.

## Approved points
1. The [editor](../01-product/scene-maker-spec.md#editor) and what it can and cannot change.
2. Nunu always stands on the ground at the left and cannot be moved.
3. Six new head items and two new celebrations ([list](#new-choices)).
4. The [texts](#texts).

## How the editor shows the scene
The Studio already shows the real kids app inside the lesson editor. The scene editor does the same: the kids app draws the scene with a sample question, and the Studio lays its handles over it.

| | Reason |
|---|---|
| No second drawing code | What you see is exactly what the child gets |
| No new package, no copies of Nunu's art in the Studio | Less to maintain |
| The kids app reports where the play area and the question card are | Handles sit in the right place on every screen size |
| Changes are sent while dragging, at most once per screen frame | The picture follows the hand |

It needs `VITE_KIDS_ORIGIN` and `VITE_ADMIN_ORIGIN`, as the lesson preview does today. Without them the editor says so.

## What M13 and M14 left to use
Checked on 2026-12-25. No approved point changes; the cards use these parts instead of making new ones.

| Card | Use |
|---|---|
| M15-02 | The scene format is the one of the plan: ground position in percent, at most six friends. `scenes`, `art-corner` and `catalog` are already refused as names (`reserved-ids.ts`). `ArtCornerPublisher.cs` shows the order: files first, then the list, then the database |
| M15-03 | `PreviewScreen.tsx` already chooses by message (`preview-lesson`, `preview-coloring`); `preview-scene` is the third. Limit number and size of pictures as `read-coloring.ts` does |
| M15-04 | Today: two head items and two celebrations (`scene.ts`). An older app shows a lesson without its scene when the scene has something unknown; nothing to build for that |
| M15-06 | Calls go through `staff-call.ts`. Menu entries only for admins exist since the Art corner |
| M15-09 | `FileDrop.tsx` for uploading; `line-picture.ts` shows how to shrink and save as WebP with a second, lower quality. Removing white is different work: `clean-lines.ts` makes lines from a scan |
| M15-02, M15-05 | A new HTTP method must be allowed for browsers (`CorsSettings.cs`); `BrowsersMayUseEveryMethod` tests it |

## Order of work
| Wave | Cards |
|---|---|
| 1 | M15-00 your approval |
| 2 | M15-01 art for four themes (you) · M15-02 API: scenes · M15-03 kids: scene preview |
| 3 | M15-04 new clothes and celebrations · M15-05 API: where scenes are used · M15-06 Studio: scenes page |
| 4 | M15-TA API gate · M15-07 editor logic · M15-10 choose scenes and poses |
| 5 | M15-08 editor canvas |
| 6 | M15-09 pictures, movement, outfit |
| 7 | M15-11 checks and publishing |
| 8 | M15-TB Studio gate |
| 9 | M15-12 templates with the final art |
| 10–11 | M15-13 security review · M15-14 milestone review |

**After M15-08 you try the editor** with the forest scene, before the rest is built on it. Your art is needed only for M15-12.

## New choices
| Theme | Head item | Celebration | Friends |
|---|---|---|---|
| Space station | `astronaut-visor` | `stars`, a small rocket crossing | robot, small alien |
| Magical garden | `flower-wreath` | `petals` | butterfly, snail |
| Farm | `straw-hat` | `leaves` | hen, lamb |
| Dinosaur island | `explorer-hat` | `leaves` | long-neck dinosaur, baby dinosaur |
| Any | `glasses`, `party-hat` | | |

All are drawn in code like the crown and the mask, placed by Nunu's eyes, so they fit every pose.

## Data
| Table | Fields |
|---|---|
| `scene` | `id, slug, name jsonb, archived, current_published_version?, draft jsonb, draft_updated_at, created_at` |
| `scene_version` | `scene_id, version, content jsonb, published_at` (never changed) |
| `island`, `lesson` | `scene_id?` |
| Lesson content | optional `thinkingPose` on an activity |

One draft per scene, and one row per published version. "Changed since publishing" means the draft differs from the latest version.

## Texts
For the Studio, `TODO(review-vi)`.

| English | Tiếng Việt |
|---|---|
| Scenes · New scene · Blank · From a template · Copy | Cảnh · Cảnh mới · Trống · Từ mẫu · Tạo bản sao |
| Draft · Published · Changed since publishing · Archived | Bản nháp · Đã xuất bản · Có thay đổi chưa xuất bản · Đã lưu trữ |
| Used on: {{places}} · Not used yet | Đang dùng ở: {{places}} · Chưa dùng |
| Archive · Bring back · This scene is in use. Choose another one there first. | Lưu trữ · Khôi phục · Cảnh này đang được dùng. Hãy chọn cảnh khác ở đó trước. |
| Computer · Tablet · Phone | Máy tính · Máy tính bảng · Điện thoại |
| Thinking · Right answer · Wrong answer | Đang nghĩ · Trả lời đúng · Trả lời sai |
| Pictures · Background · Add a friend · Upload | Hình · Nền · Thêm bạn · Tải lên |
| Make the white background see-through | Làm trong suốt nền trắng |
| Size · Turn · Mirror · Movement · In front · Behind | Cỡ · Xoay · Lật · Chuyển động · Ra trước · Ra sau |
| None · Hop · Swim · Crawl | Không · Nhảy · Bơi · Bò |
| Hide on phones · Show on phones | Ẩn trên điện thoại · Hiện trên điện thoại |
| Celebration · Petals · Bubbles · Stars · Leaves · Picture that crosses | Ăn mừng · Cánh hoa · Bong bóng · Ngôi sao · Lá cây · Hình bay ngang |
| Nunu wears · Scarf · Backpack | Nunu đội · Khăn · Ba lô |
| Nothing · Leaf crown · Diving mask · Astronaut visor · Flower wreath · Straw hat · Explorer hat · Glasses · Party hat | Không · Vương miện lá · Kính lặn · Mũ phi hành gia · Vòng hoa · Mũ rơm · Mũ thám hiểm · Kính · Mũ tiệc |
| Undo · Do again · Saved · Saving… · Not saved. Trying again. | Hoàn tác · Làm lại · Đã lưu · Đang lưu… · Chưa lưu được. Đang thử lại. |
| This scene was changed in another window. Load the newer one? | Cảnh này đã được sửa ở cửa sổ khác. Tải bản mới hơn? |
| Partly behind the question card | Bị thẻ câu hỏi che một phần |
| Check and publish · Children see it the next time they are online. | Kiểm tra và xuất bản · Bé sẽ thấy khi có mạng lần tới. |
| Earlier versions · Use this version again | Các bản trước · Dùng lại bản này |
| Scene of this island · Scene of this lesson · Same as the island · No scene | Cảnh của đảo · Cảnh của bài · Giống đảo · Không có cảnh |
| Nunu while thinking · Automatic | Nunu khi đang nghĩ · Tự động |
| The editor needs the address of the kids app. | Cần có địa chỉ ứng dụng của bé để mở trình sửa. |

Check messages are listed in [M15-11](tasks/m15/m15-11-checks-publish.md#checks).

## Out of scope
AI (M16), everything under [Not included](../01-product/scene-maker-spec.md#not-included), swaying plants cut out of the background, animated pictures, scheduling scenes by date.

## Risks
| Risk | Answer |
|---|---|
| M13 changes the format | M15-00 compares; only M15-02 to M15-05 know the format in detail |
| Dragging feels late because the picture is in another window | Handles move at once in the Studio; the picture follows within a frame or two. Checked by you after M15-08 |
| A published scene looks wrong on one screen size | All three sizes are shown and checked before publishing |
| A lost picture | Published versions have their own copies of all pictures |
| New head items do not fit every pose | Placed by the eyes, and every pose × item is looked at in M15-04 |
