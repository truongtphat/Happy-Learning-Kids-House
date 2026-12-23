---
category: delivery
title: "M10-02 Studio frame, small components and all new texts"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-02
milestone: M10
feature: M10-FB
type: build
wave: 1
depends_on: [M9-08]
model: main
owns: [apps/admin/src/app/, apps/admin/src/shared/, apps/admin/src/locales/, apps/admin/src/features/session/, apps/admin/src/main.tsx, packages/ui/]
---

# M10-02 Studio frame, small components and all new texts

## Goal
The Studio looks like a finished tool: side menu, icons, right fonts, compact controls. Look: `studio.html` in the prototype.

## Changes
| Part | Change |
|---|---|
| `AppLayout` | Side menu with icons (Home, Lessons, Media library, Voices); role, language and sign out at its foot. Below 900 px it becomes a row at the top |
| Fonts | Load Baloo 2 (already used by the kids app), so headings stop falling back to a system font |
| `packages/ui` icons | Add book, image, voice, globe, search, upload, plus, pencil, clock, close, up, down, warn, logout |
| `shared/ui/` | `Panel`, `IconButton`, `FilterButtons`, `SearchField`, `ConfirmDialog` (native `<dialog>`), `Notice`. Targets ≥ 44 px, text ≥ 16 px |
| Sign-in | One centered panel; behavior unchanged |
| `en.json`, `vi.json` | **All new M10 texts are added here**, so no other M10 card edits these files |

## New texts (Vietnamese approved by the user on 2026-12-23)
| English | Vietnamese |
|---|---|
| Home | Trang chính |
| What needs you | Việc cần làm |
| Waiting for your review | Đang chờ bạn duyệt |
| Drafts to finish | Bản nháp cần hoàn thành |
| Live lessons by island | Bài đã xuất bản theo đảo |
| Nothing is waiting for you. | Hiện không có việc nào đang chờ. |
| Review · Continue · Open · Edit | Duyệt · Làm tiếp · Mở · Sửa |
| Find a lesson · All · Version | Tìm bài học · Tất cả · Phiên bản |
| No lesson matches. Try another word or status. | Không có bài nào khớp. Hãy thử từ khác hoặc trạng thái khác. |
| Clear filters | Xóa bộ lọc |
| Lesson details · Ready for review | Thông tin bài học · Sẵn sàng gửi duyệt |
| {{count}} things to fix | {{count}} mục cần sửa |
| Saved · Unsaved changes | Đã lưu · Có thay đổi chưa lưu |
| Live preview · Playing in · Play again | Xem thử trực tiếp · Ngôn ngữ xem thử · Chơi lại |
| The preview could not be opened. | Chưa mở được phần xem thử. |
| {{field}}: Vietnamese is missing · {{field}}: English is missing | {{field}}: thiếu tiếng Việt · {{field}}: thiếu tiếng Anh |
| The answers must include {{count}} · Pick one correct answer | Các đáp án phải có số {{count}} · Hãy chọn một đáp án đúng |
| Hint and feedback · Answers · Pairs · Correct order | Gợi ý và phản hồi · Đáp án · Các cặp · Thứ tự đúng |
| Draft saved · Sent for review · Published · Sent back to the author | Đã lưu bản nháp · Đã gửi duyệt · Đã xuất bản · Đã gửi lại cho tác giả |
| Publish this lesson? | Xuất bản bài học này? |
| Children get it the next time their device is online. | Các bé sẽ nhận bài khi thiết bị có mạng lần tới. |
| What should the author change? · Send · Cancel | Tác giả cần sửa gì? · Gửi · Hủy |
| You are reviewing. Play it on the right, then decide. | Bạn đang duyệt. Hãy chơi thử ở bên phải rồi quyết định. |
| Drop pictures or audio here · Choose files · Find a picture | Thả hình ảnh hoặc âm thanh vào đây · Chọn tệp · Tìm hình ảnh |
| Picture name · Listen | Tên hình ảnh · Nghe thử |

## Rules
- The kids app's look and size must not change: new icons are only pulled in where used.

## Tests to write
| Test file | Asserts |
|---|---|
| `AppLayout.test.tsx` | menu entries by role; the current page is marked; language and sign out work |
| `ConfirmDialog.test.tsx` | focus goes in and comes back; Escape cancels |
| locale test | EN and VI have the same keys |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report

Done 2026-12-23.
- **Icons:** the Studio's icons are a separate `ToolIcon` in `packages/ui`. In the existing `Icon` they would have been downloaded by every child. Checked in the build: none reach the kids app (132.65 kB, 411 kids tests pass).
- **Added beyond the card:** button size `compact` (44 px), `buttonClasses` and `LinkButton` for links that look like buttons, `Dialog` under `ConfirmDialog` (needed by M10-05), and the app icon in `apps/admin/public/`.
- **Texts:** all are in `en.json` and `vi.json`. "Version", "Pairs", "Correct order" and "Lesson details" already existed. Keys not used yet belong to M10-04 to M10-07; gate M10-TA removes leftovers.
- **Checked in the browser** at 1366×768, 820×1180 and 375×667: no sideways scrolling, frame targets are at least 44 px.
