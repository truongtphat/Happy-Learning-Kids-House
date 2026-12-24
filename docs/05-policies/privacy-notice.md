---
category: policies
title: "Privacy notice, sign-up consent and legal checklist"
status: draft
updated: 2026-12-23
related:
  - 05-policies/child-safety-and-privacy.md
  - 05-policies/security.md
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
---

# Privacy notice, sign-up consent and legal checklist

Draft text for the public privacy notice (linked from the landing page and the parent area) and the sign-up consent. **Not legal advice: a professional reviews it before the public launch** ([policy](child-safety-and-privacy.md#legal)). Everything in `[brackets]` is filled in by the operator before launch. The Vietnamese text is machine-written and needs a native review (`TODO(review-vi)`).

The notice describes only what the app really does today. If the data model changes, change this page in the same commit.

## What the app stores (source of truth for both notices)
| Data | About | Why | Where it comes from |
|---|---|---|---|
| Email, password (stored only as a salted hash), app language, time of consent and version of its text | Parent | Sign-in, proof of consent | Parent at sign-up |
| Nickname, avatar, birth year, language | Child | Personalise the app, choose the right content | Parent |
| Three secret pictures (stored only as a hash), optional | Child | Let a child open their own profile | Parent |
| Each lesson start, answer (right or wrong, which try) and finish, with its time | Child | Work out progress and stickers | The app, while the child plays |
| Completed lessons, best stars, tries, daily play seconds, earned stickers | Child | Save progress, show the parent dashboard, give stickers | The app, while the child plays |
| Per lesson: how often opened, how long (without the time the app was hidden), how many questions, how many right the first time, when last played | Child | Show the adult what the child practised and where help is useful | Worked out from the answers and times the app sends |
| Per day: time in the Art corner and the number of drawings worked on. Never a drawing | Child | Show the adult how the time was spent | The app, while the child draws |
| A random number per child and device | Child | Add up the play time of several devices | The app |
| Learning paths: name, lessons in order, when made and changed, which child has one and since when | Child | Let the adult choose what the child learns next | Parent |
| Until when a child may play, when that was changed, and whether it was renewed on the child's device | Child | Let the adult decide how long the child plays | Parent |
| Daily play time limit | Child | Let the adult limit play per day | Parent |
| Linked devices: kind (phone, tablet, computer), when linked and last used, and a token hash with its device cookie (HttpOnly, strictly necessary) | Child | Let the child play on their own device without signing in | The server |
| Grown-up PIN (stored only as a slow hash, also on the child's devices), optional | Parent | Renew without internet | Parent |
| Sign-in sessions (times and a token hash) and the refresh cookie (HttpOnly, strictly necessary) | Parent | Keep the parent signed in | The server |
| Anonymous totals per day: app opens, lessons started and finished, wrong answers per activity type, loading time, kind of device (phone, tablet, desktop). Kept 400 days. Not counted without an account | Nobody: not linked to a parent, child or device | Find and fix what is slow or confusing | The app, always on, sent without the sign-in |

**Only on the device, never sent to us:** what the child draws in the Art corner, with a small picture of it and its dates. It is deleted when the child throws it away, and with sign-out, the child or the account; the app names the number of drawings first.

Not collected: child email, real name, photo, drawings, location, contacts, advertising ids. No ads, no third-party analytics or trackers, no external links in the kids area. Lessons work offline; progress is saved on the device first and synced when online.

## Privacy notice: English
**Who we are.** DreamyLearn is operated by `[operator name, address]`. Contact for privacy questions: `[privacy contact email]`.

**What we collect and why.** We collect only what the app needs: for a parent, an email, a password (kept as a salted hash) and the language; for each child, a nickname, an avatar, a birth year, a language, and learning progress (each answer and when it was given, completed lessons, stars, tries, time spent on each lesson, minutes played per day on each device, minutes in the Art corner and the number of drawings, stickers), the learning paths you make (name, lessons and which child has one), until when and how long per day they may play, and the kind of each device you connect for them. If you choose a grown-up PIN, we keep it only as a hash. We never ask for a child's email, real name, photo or location. Drawings stay on the device they were made on: we never receive them and cannot bring them back.

**How we use it.** To let the child learn and keep their progress, to show you how your child is doing, and to keep the service secure. We do not sell data, show ads or share it with advertisers. We do not use third-party tracking or analytics. The app counts anonymous totals (like "lessons finished today on phones") to help us improve it; they cannot be traced to you or your child.

**Children.** The app is for children aged 6 to 8 and is set up by a parent or guardian. A child's profile is created only after the parent gives consent, and the child plays only for as long as the parent allows. Without an account two sample lessons are open, and nothing about them is saved. The parent area is protected by a parent check.

**Where it is kept and who can see it.** On our server `[hosting provider and country]` and on the devices your child plays on, so lessons work offline. Our service providers (hosting and network) process it only to run the service. `[Add any transfer of data outside Vietnam here.]`

**How long.** Until you delete it. We delete accounts you remove right away, and backups within `[30]` days. Logging out, deleting a child or deleting the account also removes the children's data from that device; on other devices you signed in on, log out there too. A device you connected for one child keeps that child's data until you disconnect it, or delete the child or the account; it is removed when the device is next online.

**Your rights.** In the parent area you can download all your family's data and delete the account, with all children's data. You can also ask us to correct data or withdraw consent at `[privacy contact email]`. We answer within `[72 hours or the legal period]`.

**Security.** Passwords are hashed, connections are encrypted and access is limited. If something goes wrong with your data we will tell you and the authorities as the law requires.

**Changes.** We will tell you in the app before important changes. Last updated: `[date]`.

## Thông báo quyền riêng tư: Tiếng Việt (TODO(review-vi))
**Chúng tôi là ai.** DreamyLearn do `[tên đơn vị vận hành, địa chỉ]` vận hành. Liên hệ về quyền riêng tư: `[email liên hệ]`.

**Chúng tôi thu thập gì và để làm gì.** Chúng tôi chỉ thu thập những gì ứng dụng cần: với phụ huynh là email, mật khẩu (được mã hóa một chiều, chúng tôi không đọc được) và ngôn ngữ; với mỗi bé là biệt danh, ảnh đại diện, năm sinh, ngôn ngữ và tiến độ học (từng câu trả lời và thời điểm trả lời, bài đã hoàn thành, số sao, số lần thử, thời gian học từng bài, số phút chơi mỗi ngày trên từng thiết bị, số phút ở Góc vẽ và số bức tranh, hình dán), các lộ trình học bạn tạo (tên, bài học và bé nào đang học), thời hạn và thời lượng mỗi ngày bé được học, và loại của mỗi thiết bị bạn kết nối cho bé. Nếu bạn chọn mã PIN người lớn, mã cũng được mã hóa một chiều và chúng tôi không đọc được. Chúng tôi không bao giờ hỏi email, họ tên thật, ảnh hay vị trí của bé. Tranh bé vẽ chỉ nằm trên thiết bị đã vẽ: chúng tôi không nhận được và không thể khôi phục.

**Chúng tôi dùng dữ liệu thế nào.** Để bé học và lưu tiến độ, để cha mẹ xem bé học ra sao, và để giữ dịch vụ an toàn. Chúng tôi không bán dữ liệu, không hiển thị quảng cáo và không chia sẻ cho nhà quảng cáo. Chúng tôi không dùng công cụ theo dõi hay phân tích của bên thứ ba. Ứng dụng đếm các con số tổng ẩn danh (như "số bài học hoàn thành hôm nay trên điện thoại") để giúp chúng tôi cải thiện; các con số này không thể truy ngược về bạn hay bé.

**Trẻ em.** Ứng dụng dành cho trẻ 6 đến 8 tuổi và do cha mẹ hoặc người giám hộ thiết lập. Hồ sơ của bé chỉ được tạo sau khi cha mẹ đồng ý, và bé chỉ học trong thời gian cha mẹ cho phép. Khi chưa có tài khoản, bé học thử được hai bài và không có gì được lưu lại. Khu vực dành cho người lớn được bảo vệ bằng bước kiểm tra phụ huynh.

**Dữ liệu được lưu ở đâu và ai xem được.** Trên máy chủ của chúng tôi `[nhà cung cấp và quốc gia]` và trên các thiết bị bé dùng để học, để bài học chạy được khi không có mạng. Các nhà cung cấp dịch vụ (lưu trữ, mạng) chỉ xử lý dữ liệu để vận hành dịch vụ. `[Ghi rõ nếu dữ liệu được chuyển ra ngoài Việt Nam.]`

**Lưu trong bao lâu.** Cho đến khi bạn xóa. Tài khoản bạn xóa sẽ được xóa ngay, bản sao lưu được xóa trong `[30]` ngày. Khi bạn đăng xuất, xóa hồ sơ của bé hoặc xóa tài khoản, dữ liệu của các bé trên thiết bị đó cũng được xóa; với các thiết bị khác mà bạn đã đăng nhập, hãy đăng xuất trên từng thiết bị. Thiết bị bạn đã kết nối cho một bé sẽ giữ dữ liệu của bé đó cho đến khi bạn ngắt kết nối, xóa hồ sơ của bé hoặc xóa tài khoản; dữ liệu được xóa khi thiết bị có mạng trở lại.

**Quyền của bạn.** Trong khu vực người lớn, bạn có thể tải xuống toàn bộ dữ liệu của gia đình và xóa tài khoản cùng dữ liệu của các bé. Bạn cũng có thể yêu cầu chỉnh sửa dữ liệu hoặc rút lại sự đồng ý qua `[email liên hệ]`. Chúng tôi phản hồi trong `[72 giờ hoặc thời hạn theo luật]`.

**Bảo mật.** Mật khẩu được mã hóa một chiều, chúng tôi không đọc được; kết nối được mã hóa và quyền truy cập bị giới hạn. Nếu dữ liệu của bạn gặp sự cố, chúng tôi sẽ thông báo cho bạn và cơ quan chức năng theo quy định.

**Thay đổi.** Chúng tôi sẽ báo trong ứng dụng trước khi có thay đổi quan trọng. Cập nhật lần cuối: `[ngày]`.

## Sign-up consent text
Shown with a tick box on the sign-up form (key `account.consent`; keep the box unticked by default and the link to the notice next to it).

- **EN:** I am the parent or guardian of the child. I agree that DreamyLearn stores my email and my child's nickname, avatar, birth year, language and learning progress as described in the privacy notice. I can download or delete this data at any time.
- **VI** (`TODO(review-vi)`): Tôi là cha mẹ hoặc người giám hộ của bé. Tôi đồng ý để DreamyLearn lưu email của tôi và biệt danh, ảnh đại diện, năm sinh, ngôn ngữ và tiến độ học của bé như mô tả trong thông báo quyền riêng tư. Tôi có thể tải xuống hoặc xóa dữ liệu này bất cứ lúc nào.

The app's current sign-up text is shorter and does not mention the email, birth year or the download/delete right. After the lawyer's review, update `account.consent` in `en.json`/`vi.json` together with a new version in `consent-version.ts` and `ConsentVersions.cs` (a test fails otherwise). The link to the notice is in place.

## Legal checklist
Law 91/2025/QH15 and Decree 356/2025/NĐ-CP apply since 2026-01-01 and replaced Decree 13/2023. **We have not read the official text of the Law**; the rules below come from law-firm summaries and an online copy of Decree 356, partly read in summary. The lawyer confirms every line. `done` means the product already does it.

| # | Requirement (as we understand it) | Status | Notes |
|---|---|---|---|
| 1 | Tell people before processing what is collected, why, how, by whom, and their rights | open | This notice; linked at sign-up and in Settings once `VITE_PRIVACY_URL` is set |
| 2 | Consent can be verified, is never set by default, and we must be able to prove it (Decree 356, Art. 6) | partly | Tick box unticked by default; time and text version stored. We do not check that the person is the parent |
| 3 | Child's own consent from age 7 (Law, Art. 24.2 for publishing private life; Decree 330/2026, Art. 60.1c may be broader) | open | Our users are 6–8 |
| 4 | Check the child's age before processing (Decree 330/2026, Art. 60.1a) | open | The parent types a birth year; nothing checks it |
| 5 | Is learning progress "sensitive" data (tracking of behaviour in online services, Decree 356, Art. 4)? | open | If yes, extra duties apply and the small-business exemptions are lost |
| 5a | Does the consent text ("learning progress") cover the time per lesson, the time in the Art corner and the number of drawings? | open | New since M14. Drawings themselves stay on the device |
| 6 | Collect only what is needed | done | Data table above; a model test guards the child fields |
| 7 | Access, correction, deletion, withdrawal: reply in 2 working days, act in 10–20 days (Decree 356, Art. 5) | partly | Download and delete are in the app; correction by editing the profile; the rest by email. A parent who lost the password must write to us |
| 8 | Processing impact assessment within 60 days of starting (Decree 356, Art. 19) | open | Does the pilot start the clock? Exemptions depend on the operator's legal form |
| 9 | Cross-border transfer assessment within 60 days of the transfer (Decree 356, Art. 18) | open | Depends on the server, backups and Cloudflare; no server is chosen before the advice |
| 10 | Data protection officer or service | open | Small businesses may be exempt |
| 11 | Report a breach | open | Summaries disagree on when 72 hours applies; needs an owner, a contact and a template |
| 12 | Delete data on request and when no longer needed | partly | `DELETE /account`; backups age out in `[30]` days (set the real number); no rule yet for unused accounts |
| 13 | Security measures | done (see [security](security.md)) | M6-08 is the pre-launch review |

## Open items
- Fill the operator name, contact, hosting country, retention period and response time.
- Native review of the Vietnamese text.
- Lawyer review of the notice and every `open` item above.
- Update the sign-up consent text after the review.
