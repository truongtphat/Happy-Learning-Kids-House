---
category: delivery
title: "M14 plan: Art corner and learning record"
status: decided
updated: 2026-12-24
related:
  - 01-product/art-corner-spec.md
  - 01-product/learning-record-spec.md
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/data-model.md
---

# M14 plan: Art corner and learning record

**Approved on 2026-12-23. Nothing is built; it starts after [M18](m18-plan.md), [M20](m20-plan.md) and [M21](m21-plan.md)** (decided 2026-12-24; before: after M13).

## Goal
1. A child can draw and color freely, and continue any time ([spec](../01-product/art-corner-spec.md)).
2. The adult sees time and results for each lesson, and time in the Art corner ([spec](../01-product/learning-record-spec.md)).

They share one milestone because both change the same sync and the same parent page.

## Approved points
1. The [learning record](../01-product/learning-record-spec.md#what-is-recorded): what is and is not recorded.
2. Crayons may be brighter than the app's calm palette. The screen around the paper keeps the palette rules.
3. 30 drawings per child and device.
4. The end of the daily limit [while drawing](../01-product/art-corner-spec.md#time-limit-and-breaks).
5. The place on the map: the open water at the top right.
6. The [new texts](#new-texts).

## Checked against M13 (2026-12-24)
The plan holds; no card, order or approved point changes. To know while building:
- Every new API address needs a row in `EndpointMatrixTests`, or the build fails (M14-04, M14-05).
- Staff roles come from the database at each call. Tables that two people may edit get the same row mark as `LessonVersion` (`art_kit`, `coloring_page`).
- Kids app size before M14: 136 of 150 KB, so the drawing screen must load on demand, as planned.
- `art-corner` is reserved as a folder under `content/`; no scene can take that name.
- `e2e:demo` records the demos; add the Art corner there.

## Order of work
| Wave | Cards |
|---|---|
| 1 | M14-00 your approval |
| 2 | M14-01 pictures (you) · M14-02 shared format and first pictures · M14-03 drawing engine · M14-04 API: learning record |
| 3 | M14-05 API: pictures and crayons · M14-06 drawings on the device · M14-07 app: record lessons and art time |
| 4 | M14-TA API gate · M14-08 drawing screen, then **you try it on a real tablet** · M14-10 parent area |
| 5 | M14-09 map, gallery, limits · M14-11 Studio |
| 6 | M14-TB app gate |
| 7–8 | M14-12 security and privacy review · M14-13 milestone review |

Your pictures do not hold up the code: the prototype's five drawings are ours and are used first.

## From the prototype to the app
| In the prototype | In the app | Card |
|---|---|---|
| `BUILT` line drawings | `content/art-corner/pictures/*.webp` | M14-02 |
| `DEF` crayon boxes and sizes | `content/art-corner/art-corner.json` | M14-02 |
| `NAMES`, `nameOf()` spoken color names | `color-name.ts`, texts in both languages | M14-08 |
| `grain`, `getTip`, `stamp`, `curve` | `engine/crayon.ts` | M14-03 |
| `cut`, `trim`, `step` | `engine/history.ts` | M14-03 |
| `view`, `zoom`, `two`, pointer handling | `engine/zoom.ts`, `engine/pointers.ts` | M14-03 |
| `put`, `del`, `save`, `start` | `drawings-store.ts`, `use-drawing.ts` | M14-06 |
| Desk layout, crayon and eraser pictures, icons | `DrawingDesk.tsx` and parts | M14-08 |
| `gallery()` and "Throw away?" | `ArtCornerScreen.tsx` | M14-09 |
| Studio tabs Pictures and Crayons, `add()` line cleaning | Studio `art-corner/` | M14-11 |

**Changed on purpose:** the paper grain uses a fixed pattern (the prototype makes a new one each time, so a continued drawing would not match); saving in parts; the store belongs to a child; publishing is a step of its own.

## Data
| Where | Change |
|---|---|
| `lesson_practice` (new) | `child_id, lesson_id, visits, seconds, questions, first_try_correct, last_played_at` |
| `child_play_day` | plus `art_seconds`, `drawings` |
| `coloring_page` (new) | `id, name jsonb, theme, media_id, shown, sort, updated_at` |
| `art_kit` (new, one row) | `boxes jsonb, sizes jsonb, updated_at, published_at` |
| Device | `drawings` and `drawingTiles` in the app's own database |

`lesson_practice` is separate from `lesson_progress`, because rows of that one are sent to every device and mean "finished at least once".

## New texts
To be approved in M14-00. All Vietnamese is `TODO(review-vi)`.

**Child**
| Key | English | Tiếng Việt |
|---|---|---|
| `map.art` | Art | Vẽ |
| `draw.title` | What would you like to color? | Con muốn tô màu gì? |
| `draw.blank` | Blank page | Trang trắng |
| `draw.mine` | My drawings | Tranh của con |
| `draw.mineEmpty` | Your drawings will wait for you here. | Tranh của con sẽ chờ con ở đây. |
| `draw.continue` | Keep coloring | Tô tiếp |
| `draw.throwAway` | Throw away | Bỏ đi |
| `draw.throwAwayAsk` | Throw this drawing away? | Con muốn bỏ bức tranh này? |
| `draw.keep` | Keep it | Giữ lại |
| `draw.full` | Your folder is full. Choose a drawing to throw away. | Tập tranh đầy rồi. Con chọn một bức để bỏ đi nhé. |
| `draw.notSaved` | This drawing can't be saved here. Tell your grown-up. | Tranh này chưa lưu được. Con nói với người lớn nhé. |
| `draw.loadError` | We couldn't open the pictures. Let's try again. | Chưa mở được tranh. Mình thử lại nhé. |
| `draw.timeUp` | Your drawing is safe. Time to put the crayons away. | Tranh của con đã được lưu. Mình cất bút màu nhé. |
| `draw.timeUpButton` | All put away | Con cất xong rồi |
| `draw.undo`, `draw.redo` | Undo, Do again | Hoàn tác, Làm lại |
| `draw.zoomIn`, `draw.zoomOut` | Bigger, Smaller | Phóng to, Thu nhỏ |
| `draw.eraser` | Eraser | Cục tẩy |
| `draw.size` | Size {{number}} | Cỡ {{number}} |
| `draw.boxes`, `draw.crayons` | Crayon boxes, Crayons | Hộp bút màu, Bút màu |
| `draw.paper` | Paper: {{name}} | Giấy vẽ: {{name}} |

**Colors, read aloud by screen readers**
red đỏ · orange cam · yellow vàng · light green xanh lá nhạt · green xanh lá · dark green xanh lá đậm · turquoise xanh ngọc · sky blue xanh da trời · blue xanh dương · purple tím · light purple tím nhạt · pink hồng · light pink hồng nhạt · peach hồng đào · light brown nâu nhạt · brown nâu · dark brown nâu đậm · gray xám · black đen · white trắng · olive xanh ô liu · cream kem

**Parent area**
| Key | English | Tiếng Việt |
|---|---|---|
| `record.lessons` | Lessons | Bài học |
| `record.notFinished` | Not finished yet | Chưa học xong |
| `record.firstTry` | {{correct}} of {{total}} right the first time | Đúng ngay lần đầu {{correct}}/{{total}} câu |
| `record.noTime` | – | – |
| `record.showAll`, `record.showLess` | Show all, Show fewer | Xem tất cả, Thu gọn |
| `record.art` | Art corner | Góc vẽ |
| `record.artWeek` | Last 7 days: {{minutes}} min, {{drawings}} drawings | 7 ngày qua: {{minutes}} phút, {{drawings}} bức tranh |
| `record.artNote` | Drawings stay on the device they were made on. We never receive them. | Tranh chỉ nằm trên thiết bị đã vẽ. Chúng tôi không nhận được tranh. |
| `signOut.drawings` | {{count}} drawings on this device will be deleted. They are not saved anywhere else. | {{count}} bức tranh trên thiết bị này sẽ bị xóa. Tranh không được lưu ở nơi nào khác. |
| `signOut.deleteDrawings` | Sign out and delete them | Đăng xuất và xóa tranh |

**Studio:** listed in [M14-11](tasks/m14/m14-11-studio.md#texts).

## Out of scope
Everything under [Not included](../01-product/art-corner-spec.md#not-included), totals per lesson over all children, time per question for the adult, reports by email, and records for teachers.

## Risks
| Risk | Answer |
|---|---|
| The paper is slow on a real tablet | Tried by you in wave 4, before gallery and Studio are built |
| Lesson time counted twice when a sync repeats | Only events seen for the first time are added, in one database transaction; tested with two devices |
| Older app versions send no seconds | They stay valid; time is shown as "–" |
| Privacy texts change while the lawyer is reading | One more point in the brief. Building goes on; opening to families waits |
| The raft hides behind the Stickers button on flat phones | Checked in M14-09 at every size; the fallback is a button in the map's header |
