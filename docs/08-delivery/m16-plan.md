---
category: delivery
title: "M16 plan: AI access (MCP)"
status: decided
updated: 2026-12-25
related:
  - 01-product/ai-access-spec.md
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
  - 05-policies/security.md
  - 04-architecture/data-model.md
---

# M16 plan: AI access (MCP)

**Approved on 2026-12-23, built and closed on 2026-12-26** ([review](tasks/m16/m16-13-milestone-review.md)). M16 was "AI scenes" with our own AI provider. It is now AI access for every feature ([spec](../01-product/ai-access-spec.md)); AI built into the Studio moves to M17.

## Goal
You tell Claude or Codex "make three lessons about telling time", and find them in the Studio, checked and ready for your review. Others can do the same after you approved them. You see how the tools are used.

## Approved points
1. [What can be designed](../01-product/ai-access-spec.md#what-can-be-designed), and ideas instead of code for new islands and features.
2. [Access for others](../01-product/ai-access-spec.md#access-for-others): account, guest key, and parent accounts kept apart.
3. The [metrics](../01-product/ai-access-spec.md#metrics) and [limits](../01-product/ai-access-spec.md#limits).
4. A new package for the sign-in, OpenIddict (free, open source).
5. The [security plan](../05-policies/ai-access-security.md), with the check word, the second step for your own sign-in, and opening step by step.
6. The [texts](#texts).

## Technical choices
| Choice | Why |
|---|---|
| MCP inside the existing API at `/mcp`, with the official C# package `ModelContextProtocol.AspNetCore` | One server to run, same database and rules. A decision-log entry comes with approval; the exact version is fixed in M16-04 |
| Streamable HTTP, without server-side sessions | Survives restarts; simple behind the tunnel |
| **Sign-in with the DreamyLearn account through OAuth**, the standard of MCP, with OpenIddict inside our API | The same account and password as in the Studio. OAuth is security code we should not write ourselves |
| The Studio shows sign-in and "Allow" | Its session stays as it is; the AI tool never sees the password |
| AI tools from a fixed list, no registration by tools | Fewer attacks. The standard now prefers a web address as the tool's id, and Claude Code and Codex have one |
| Guests use a second address, `/mcp/guest`, that does not announce OAuth | A tool that sees both was reported to ignore the key |
| Tools call the same services as the Studio | One set of rules. Logic now inside endpoints moves to services first |

Checked on 2026-12-23: [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization), [C# package](https://www.nuget.org/packages/modelcontextprotocol.aspnetcore), [Codex](https://developers.openai.com/codex/mcp), [Claude Code](https://code.claude.com/docs/en/mcp), [Claude connectors](https://claude.com/docs/connectors/building/authentication). Tool ids: [client registration](https://modelcontextprotocol.io/specification/latest/basic/authorization/client-registration). These change quickly: M16-00 checks them again.

**Not yet known:** OpenIddict has an open request to support web-address ids ([#2552](https://github.com/openiddict/openiddict-core/issues/2552)), so it does not seem to do so today. Because our list is fixed, we can enter those addresses as ordinary ids and never fetch them; whether that works, also with changing local ports and tokens bound to our address, is shown by the trial at the start of M16-14. If it fails, the plan stops there and we choose again; guest keys do not depend on it.

**Checked again on 2026-12-25 (M16-00):**
- **The current MCP version is 2026-07-28.** It has no sessions and no opening handshake any more, which is what we planned. The C# package is at 2.5.0; M16-04 checks that it speaks this version and the one before.
- **The fixed list works without registration.** Tools prefer an id entered beforehand, then a web address as id. Claude Code, Codex and Claude's website have such an address. Claude uses it only when our sign-in announces `client_id_metadata_document_supported: true` and `none` among `token_endpoint_auth_methods_supported`. The specification says a server *should* fetch the document behind the address; we do not, and take only the addresses on our list.
- **Local ports change:** `localhost` and `127.0.0.1` must be accepted with any port. The answer should carry `iss`.
- OpenIddict is at 7.10.1 and #2552 is still open, so the trial at the start of M16-14 stays.

**What is missing today** (found while planning): the API cannot create a lesson or a level, only new versions; and it accepts any JSON as lesson content, because the full check runs only in the Studio. Creating lessons comes with [M20-02](tasks/m20/m20-02-create-lesson-api.md); levels and the full check are fixed in M16-02, which also closes a gap noted for the lesson maker.

## Security
Security and tests against cheating have [their own plan](../05-policies/ai-access-security.md): 50 ways to cheat, each with a rule and a test, and a separate gate (M16-TS). A failed attack test stops the milestone.

## Order of work
| Wave | Cards |
|---|---|
| 1 | M16-00 your approval |
| 2 | M16-15 close the gaps in today's code (built with M13) |
| 3 | M16-01 API: accounts, requests and guests |
| 4 | M16-16 second step for the admin sign-in |
| 5 | M16-14 sign-in for AI tools |
| 6 | M16-02 API: new levels and full checks · M16-07 Studio: access |
| 7 | M16-03 API: proposals |
| 8 | M16-04 MCP server and metrics · M16-08 Studio: inbox |
| 9 | M16-05 tools for lessons · M16-06 tools for art, scenes and ideas · M16-09 Studio: usage · M16-10 guides for the AI |
| 10 | M16-TA gate: it works |
| 11 | **M16-TS gate: attack tests** |
| 12 | M16-11 **you design with Claude and Codex** |
| 13–14 | M16-12 security review · M16-13 milestone review |

You can use it on your own computer as soon as it is built. **Others need the app online** (M3-10, M3-11) and the contributor terms.

## Tools
Names are in English and stay stable. "R" only reads.

| Tool | Area | Does |
|---|---|---|
| `get_guide` | all | R: how to write lessons, pictures, scenes; the format with examples |
| `list_curriculum` | lessons | R: goals, with the number of lessons for each |
| `list_lessons`, `get_lesson` | lessons | R: search; one lesson with its content |
| `list_levels` | lessons | R: islands and levels |
| `create_lesson` | lessons | New lesson with a first draft in a level |
| `start_lesson_version` | lessons | New draft from the published version |
| `update_lesson` | lessons | Replaces the content of an own draft |
| `check_lesson` | lessons | R: all problems, with the place and how to solve them |
| `submit_lesson` | lessons | Sends an own draft to review; only without errors |
| `list_missing_audio` | lessons | R: lessons without recordings |
| `propose_level` | lessons | New level or new order |
| `find_pictures` | all | R: search the library |
| `start_picture_upload` | all | Gives an address for one upload, valid 10 minutes |
| `list_art_corner` | art | R: pictures, boxes, sizes |
| `propose_coloring_picture`, `propose_crayons` | art | Proposals |
| `list_scenes`, `get_scene` | scenes | R: published scenes and all choices |
| `propose_scene` | scenes | New scene or changed copy, after the scene checks |
| `propose_idea` | ideas | An idea in plain text |
| `list_my_work` | all | R: own drafts and proposals, state, review notes |
| `update_proposal`, `withdraw_proposal` | all | Own open proposals |

Every writing tool answers with the id, the state and a link to the Studio.

## Data
| Table | Fields |
|---|---|
| `staff_user` | new roles `contributor` and `guest`; plus `name?, areas, access_state: waiting, approved, declined, paused, reason?, note?, terms_version?, requested_at?, decided_at?`. A guest has no email or password and cannot sign in |
| `guest_key` | `id, staff_id, hash, created_at, expires_at, last_used_at?, ended_at?` |
| `password_reset` | `staff_id, hash, expires_at, used_at?` |
| OpenIddict's own tables | AI tools on the list, connections, tokens (only as references) |
| `lesson_version`, `media_asset` | `made_with?` (name of the AI tool), and the owner of an upload |
| `content_proposal` | `id, kind, title, content jsonb, based_on?, status: open, accepted, declined, withdrawn, note?, staff_id, made_with, created_at, updated_at, decided_at?` |
| `security_event` | `id, at, kind, staff_id?, by?, detail` (codes only) |
| `ai_call` | the [recorded fields](../01-product/ai-access-spec.md#metrics) |
| `ai_usage_day` | `day, staff_id, client, tool, calls, errors, total_ms` |

## Texts
Studio, `TODO(review-vi)`.

| English | Tiếng Việt |
|---|---|
| AI access · Requests · People · Guests · Connected tools · Usage · Inbox | Quyền dùng AI · Yêu cầu · Mọi người · Khách · Công cụ đã kết nối · Mức sử dụng · Hộp duyệt |
| Request access | Xin quyền truy cập |
| Your name · Email · Password · What would you like to make? · Areas | Tên của bạn · Email · Mật khẩu · Bạn muốn tạo nội dung gì? · Phạm vi |
| Lessons · Art corner · Scenes · Ideas | Bài học · Góc vẽ · Cảnh · Ý tưởng |
| I accept the contributor terms. | Tôi đồng ý với điều khoản đóng góp. |
| Thank you. Sign in with this email to see the answer. | Cảm ơn bạn. Hãy đăng nhập bằng email này để xem câu trả lời. |
| Your request is waiting · Approved · Declined | Yêu cầu của bạn đang chờ · Đã duyệt · Bị từ chối |
| The email is not checked. Approve only people you know. | Email chưa được xác minh. Chỉ duyệt người bạn quen biết. |
| Your check word: {{word}}. Tell it to the person who approves you, by phone or in person. | Từ kiểm tra của bạn: {{word}}. Hãy nói từ này cho người duyệt, qua điện thoại hoặc gặp trực tiếp. |
| Enter the check word the person told you. | Nhập từ kiểm tra mà người đó đã nói với bạn. |
| Security log · Paused after many refused calls | Nhật ký bảo mật · Đã tạm dừng vì nhiều lượt bị từ chối |
| This changed since you opened it. Look again. | Nội dung đã thay đổi từ khi bạn mở. Hãy xem lại. |
| Approve · Decline · Reason | Duyệt · Từ chối · Lý do |
| Pause access · Resume · New password link | Tạm dừng quyền · Tiếp tục · Liên kết đặt lại mật khẩu |
| {{tool}} wants to use your DreamyLearn account | {{tool}} muốn dùng tài khoản DreamyLearn của bạn |
| It can: read published content, and make drafts for {{areas}}. It cannot publish, delete, or see families. | Công cụ có thể: đọc nội dung đã xuất bản và tạo bản nháp cho {{areas}}. Công cụ không thể xuất bản, xóa hay xem thông tin gia đình. |
| Allow only if you started this yourself. | Chỉ cho phép nếu chính bạn đã bắt đầu việc này. |
| Allow · Don't allow · Disconnect | Cho phép · Không cho phép · Ngắt kết nối |
| New guest access · Valid for {{count}} days | Thêm quyền cho khách · Có hiệu lực {{count}} ngày |
| This person accepted the contributor terms. | Người này đã đồng ý với điều khoản đóng góp. |
| Copy this key now. It cannot be shown again. | Hãy sao chép khóa ngay. Khóa sẽ không hiện lại. |
| Last used · Never used · Expired · End access | Dùng lần cuối · Chưa dùng · Đã hết hạn · Kết thúc quyền |
| How to connect | Cách kết nối |
| Made with {{tool}} by {{name}} | {{name}} tạo bằng {{tool}} |
| Accept as draft · Changed since it was made | Nhận làm bản nháp · Đã thay đổi từ khi tạo |
| Calls · Errors · Average time · Accepted | Lượt gọi · Lỗi · Thời gian trung bình · Được nhận |
| Most frequent problems | Lỗi thường gặp nhất |
| AI access is on · Turn off all AI access | Quyền dùng AI đang bật · Tắt toàn bộ quyền dùng AI |

## Out of scope
AI inside the Studio (M17), signing in with Google or others, sending emails, access for parents, making pictures on our server, automatic acceptance.

## Risks
| Risk | Answer |
|---|---|
| Many weak drafts instead of a few good ones | Guides, strict checks, limits, and the accepted rate in the metrics |
| Pictures: not every AI tool can make or upload them | It can use the library, or list what is missing with a prompt |
| MCP and its tools change | Thin layer over our services; versions fixed; tested with the real tools in M16-11 |
| Vietnamese by AI sounds unnatural | The guide has our approved words; you still review it |
| The sign-in standard for AI tools is young, and tools differ | Trial with the real tools first (M16-14); guest keys as the second way |
| Contributors before the lawyer's answer | Requests stay switched off until you turn them on |
