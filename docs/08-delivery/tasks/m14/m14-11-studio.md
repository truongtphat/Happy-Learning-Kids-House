---
category: delivery
title: "M14-11 Studio: pictures and crayons"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-11
milestone: M14
feature: M14-FC
type: build
wave: 5
depends_on: [M14-05, M14-08]
model: main
owns: [apps/admin/src/, apps/kids/src/features/preview/]
---

# M14-11 Studio: pictures and crayons

## Goal
You manage the Art corner as in the prototype's Studio tab.

## Files
| File | Purpose |
|---|---|
| `art-corner/ArtCornerScreen.tsx` | tabs Pictures and Crayons, publish bar |
| `art-corner/PictureList.tsx`, `PictureRow.tsx`, `AddPictures.tsx` | pictures |
| `art-corner/clean-lines.ts` | pure: turns a scan into lines only |
| `art-corner/CrayonBoxes.tsx`, `CrayonSizes.tsx`, `kit-draft.ts` | crayons |
| `art-corner/art-corner-api.ts` | calls, with `withSession` |
| `app/routes.tsx`, `AppLayout.tsx` | `/art-corner`, menu entry for admins only |
| kids `preview/` | message `preview-coloring`: opens the desk, saves nothing |

## How
- **Cleaning:** fit the picture into 1400 × 1400 with 4 % margin on white. Per point: brightness `L = 0.3 R + 0.59 G + 0.11 B`; color becomes ink `#2f3437`, opacity `(215 - L) × 1.7`, from 0 to 255. Show before and after, with a slider for 215 (150–240), so faint pencil or gray paper can be saved too.
- Save as WebP at 0.9. Over 100 KB: try 0.75, then say that the picture has too much detail. Files up to 12 MB, PNG, JPG or WebP, several at once, also by dropping.
- **Try** opens the kids app's desk with the picture, before it is published.
- Order by "Move up" and "Move down" as in learning paths.
- Crayons: a color field, plus the code as text. Remove asks once ("Remove for good?"). A sample line for each size. "Back to the original crayons" asks first.
- Pictures save each change by itself; the kit has Save. **Publish** makes both visible, with a list of what changes for children.

## Texts
EN and VI, `TODO(review-vi)`:
| English | Tiếng Việt |
|---|---|
| Art corner · Pictures · Crayons | Góc vẽ · Tranh tô màu · Bút màu |
| Add pictures | Thêm tranh |
| Dark lines on white paper. White becomes see-through. | Nét đậm trên giấy trắng. Phần trắng sẽ trong suốt. |
| Line strength | Độ đậm của nét |
| Too much detail. Use a simpler picture. | Tranh quá nhiều chi tiết. Hãy dùng tranh đơn giản hơn. |
| Name in English · Name in Vietnamese · Theme | Tên tiếng Anh · Tên tiếng Việt · Chủ đề |
| Try · Show to children · Hide · Remove · Remove for good? | Thử · Cho bé thấy · Ẩn · Xóa · Xóa hẳn? |
| Started drawings stay as they are. | Tranh đang vẽ dở vẫn giữ nguyên. |
| Crayon boxes · Add a box · Add a color | Các hộp bút · Thêm hộp · Thêm màu |
| Children need at least one box. | Bé cần ít nhất một hộp bút. |
| Crayon sizes · Add a size | Cỡ bút · Thêm cỡ |
| Back to the original crayons | Về bộ bút màu ban đầu |
| Not published yet: {{count}} changes · Publish · Published | Chưa xuất bản: {{count}} thay đổi · Xuất bản · Đã xuất bản |
| Friends · Sea · Garden · Space · Dinosaurs · Farm · Forest · Other | Bạn bè · Biển · Khu vườn · Vũ trụ · Khủng long · Nông trại · Khu rừng · Khác |

## Tests to write
| Test file | Asserts |
|---|---|
| `clean-lines.test.ts` | white → clear, black → full, gray in between; limit moves it |
| `kit-draft.test.ts` | 13th color, 7th box, last visible box, sizes stay in order |
| `ArtCornerScreen.test.tsx` | add, name, show, order, publish; missing name blocks showing; authors do not see the menu |
| kids `PreviewScreen.test.tsx` | coloring preview from the Studio's address only; nothing stored |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0.

## Report

Done 2026-12-25.
- Tried for real with the API and a browser, which found a fault no unit test could: the API did not let a browser use `PATCH`, so no picture could be renamed or shown. Fixed in `CorsSettings.cs`; `EndpointMatrixTests` now checks this for every address.
- Pictures are cleaned and previewed first and added with one button. They start hidden, with the file name as the English name.
- All size sliders share one scale; a slider stops before its neighbor.
- "Back to the original crayons" reads `content/art-corner/art-corner.json`, so there is one source. The Studio depends on `@dreamylearn/content` for it.
- Publishing waits until changed crayons are saved.
- A picture that was uploaded but could not be added stays in the media library.
- Calls to the API are settled in one place now (`session/staff-call.ts`), as a separate commit.
