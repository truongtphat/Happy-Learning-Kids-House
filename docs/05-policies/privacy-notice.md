---
category: policies
title: "Privacy notice, sign-up consent and Decree 13 checklist"
status: draft
updated: 2026-12-22
related:
  - 05-policies/child-safety-and-privacy.md
  - 05-policies/security.md
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
---

# Privacy notice, sign-up consent and Decree 13 checklist

Draft text for the public privacy notice (linked from the landing page and the parent area) and the sign-up consent. **Not legal advice: a professional reviews it before the public launch** ([policy](child-safety-and-privacy.md#legal)). Everything in `[brackets]` is filled in by the operator before launch. The Vietnamese text is machine-written and needs a native review (`TODO(review-vi)`).

The notice describes only what the app really does today. If the data model changes, change this page in the same commit.

## What the app stores (source of truth for both notices)
| Data | About | Why | Where it comes from |
|---|---|---|---|
| Email, password (stored only as a salted hash), app language, time of consent | Parent | Sign-in, account recovery, proof of consent | Parent at sign-up |
| Nickname, avatar, birth year, language, voice preference | Child | Personalise the app, choose the right content | Parent |
| Three secret pictures (stored only as a hash), optional | Child | Let a child open their own profile | Parent |
| Completed lessons, best stars, tries, daily play seconds, earned stickers | Child | Save progress, show the parent dashboard, give stickers | The app, while the child plays |
| Refresh cookie (HttpOnly, strictly necessary) | Parent | Keep the parent signed in | The server |
| Anonymous totals per day: app opens, lessons started and finished, wrong answers per activity type, loading time, kind of device (phone, tablet, desktop). Kept 400 days | Nobody: not linked to a parent, child or device | Find and fix what is slow or confusing | The app, always on, sent without the sign-in |

Not collected: child email, real name, photo, location, contacts, advertising ids. No ads, no third-party analytics or trackers, no external links in the kids area. Lessons work offline; progress is saved on the device first and synced when online.

## Privacy notice: English
**Who we are.** DreamyLearn is operated by `[operator name, address]`. Contact for privacy questions: `[privacy contact email]`.

**What we collect and why.** We collect only what the app needs: for a parent, an email, a password (kept as a salted hash) and the language; for each child, a nickname, an avatar, a birth year, a language and voice choice, and learning progress (completed lessons, stars, tries, minutes played per day, stickers). We never ask for a child's email, real name, photo or location.

**How we use it.** To let the child learn and keep their progress, to show you how your child is doing, and to keep the service secure. We do not sell data, show ads or share it with advertisers. We do not use third-party tracking or analytics. The app counts anonymous totals (like "lessons finished today on phones") to help us improve it; they cannot be traced to you or your child.

**Children.** The app is for children aged 6 to 8 and is set up by a parent or guardian. A child's profile is created only after the parent gives consent. The parent area is protected by a parent check.

**Where it is kept and who can see it.** On our server `[hosting provider and country]` and, offline, on your device. Our service providers (hosting and network) process it only to run the service. `[Add any transfer of data outside Vietnam here.]`

**How long.** Until you delete it. We delete accounts you remove right away, and backups within `[30]` days.

**Your rights.** In the parent area you can download all your family's data and delete the account, with all children's data. You can also ask us to correct data or withdraw consent at `[privacy contact email]`. We answer within `[72 hours or the legal period]`.

**Security.** Passwords are hashed, connections are encrypted and access is limited. If something goes wrong with your data we will tell you and the authorities as the law requires.

**Changes.** We will tell you in the app before important changes. Last updated: `[date]`.

## Thông báo quyền riêng tư: Tiếng Việt (TODO(review-vi))
**Chúng tôi là ai.** DreamyLearn do `[tên đơn vị vận hành, địa chỉ]` vận hành. Liên hệ về quyền riêng tư: `[email liên hệ]`.

**Chúng tôi thu thập gì và để làm gì.** Chúng tôi chỉ thu thập những gì ứng dụng cần: với phụ huynh là email, mật khẩu (chỉ lưu dạng băm có muối) và ngôn ngữ; với mỗi bé là biệt danh, hình đại diện, năm sinh, ngôn ngữ, lựa chọn giọng đọc và tiến độ học (bài đã hoàn thành, số sao, số lần thử, số phút chơi mỗi ngày, hình dán). Chúng tôi không bao giờ hỏi email, họ tên thật, ảnh hay vị trí của bé.

**Chúng tôi dùng dữ liệu thế nào.** Để bé học và lưu tiến độ, để cha mẹ xem bé học ra sao, và để giữ dịch vụ an toàn. Chúng tôi không bán dữ liệu, không hiển thị quảng cáo và không chia sẻ cho nhà quảng cáo. Chúng tôi không dùng công cụ theo dõi hay phân tích của bên thứ ba. Ứng dụng đếm các con số tổng ẩn danh (như "số bài học hoàn thành hôm nay trên điện thoại") để giúp chúng tôi cải thiện; các con số này không thể truy ngược về bạn hay bé.

**Trẻ em.** Ứng dụng dành cho trẻ 6 đến 8 tuổi và do cha mẹ hoặc người giám hộ thiết lập. Hồ sơ của bé chỉ được tạo sau khi cha mẹ đồng ý. Khu vực dành cho người lớn được bảo vệ bằng bước kiểm tra phụ huynh.

**Dữ liệu được lưu ở đâu và ai xem được.** Trên máy chủ của chúng tôi `[nhà cung cấp và quốc gia]` và, khi không có mạng, trên thiết bị của bạn. Các nhà cung cấp dịch vụ (lưu trữ, mạng) chỉ xử lý dữ liệu để vận hành dịch vụ. `[Ghi rõ nếu dữ liệu được chuyển ra ngoài Việt Nam.]`

**Lưu trong bao lâu.** Cho đến khi bạn xóa. Tài khoản bạn xóa sẽ được xóa ngay, bản sao lưu được xóa trong `[30]` ngày.

**Quyền của bạn.** Trong khu vực người lớn, bạn có thể tải xuống toàn bộ dữ liệu của gia đình và xóa tài khoản cùng dữ liệu của các bé. Bạn cũng có thể yêu cầu chỉnh sửa dữ liệu hoặc rút lại sự đồng ý qua `[email liên hệ]`. Chúng tôi phản hồi trong `[72 giờ hoặc thời hạn theo luật]`.

**Bảo mật.** Mật khẩu được băm, kết nối được mã hóa và quyền truy cập bị giới hạn. Nếu dữ liệu của bạn gặp sự cố, chúng tôi sẽ thông báo cho bạn và cơ quan chức năng theo quy định.

**Thay đổi.** Chúng tôi sẽ báo trong ứng dụng trước khi có thay đổi quan trọng. Cập nhật lần cuối: `[ngày]`.

## Sign-up consent text
Shown with a tick box on the sign-up form (key `account.consent`; keep the box unticked by default and the link to the notice next to it).

- **EN:** I am the parent or guardian of the child. I agree that DreamyLearn stores my email and my child's nickname, avatar, birth year, language and learning progress as described in the privacy notice. I can download or delete this data at any time.
- **VI** (`TODO(review-vi)`): Tôi là cha mẹ hoặc người giám hộ của bé. Tôi đồng ý để DreamyLearn lưu email của tôi và biệt danh, hình đại diện, năm sinh, ngôn ngữ và tiến độ học của bé như mô tả trong thông báo quyền riêng tư. Tôi có thể tải xuống hoặc xóa dữ liệu này bất cứ lúc nào.

The app's current sign-up text is shorter and does not mention the email, the download/delete right or the notice link. Updating `account.consent` in `en.json`/`vi.json` and linking the notice is a small follow-up card after the notice is reviewed.

## Decree 13/2023/NĐ-CP checklist
Status of each item for a professional to confirm. `done` means the product already does it; `open` needs the operator or a lawyer.

| # | Requirement (as we understand it) | Status | Notes |
|---|---|---|---|
| 1 | Tell the data subject, before processing, what is collected, why, how, who processes it and the rights | open | This notice; link it from sign-up, the landing page and the parent area |
| 2 | Consent is voluntary, specific, explicit and recorded | done (record) | `consentAt` stored; tick box unticked by default; wording above |
| 3 | Children's data: consent of the guardian; confirm with a lawyer whether a child aged 7 or over must also consent (the decree says so for children from 7) | open | Our users are 6–8: decide how the app shows the child's own agreement |
| 4 | Minimise data: only what the purpose needs | done | Data table above; model test guards the child fields |
| 5 | Data subject rights: access, correct, delete, withdraw consent, object | partly | Export and delete are in the app (M6-12, M6-03); correction is by editing the profile; others by email |
| 6 | Security measures | done (see [security](security.md)) | M6-08 is the pre-launch review |
| 7 | Personal data processing impact assessment dossier filed with the Ministry of Public Security (A05) | open | Needed for sensitive data and children's data; operator task, lawyer prepares |
| 8 | Cross-border transfer impact dossier if data leaves Vietnam | open | Depends on the hosting country and Cloudflare; decide with the lawyer |
| 9 | Notify the authority of a breach within 72 hours | open | Needs an incident process: owner, contact, template |
| 10 | Delete or return data on request and when the purpose ends | done | `DELETE /account`; backups age out in `[30]` days (set the real number) |
| 11 | Name a person or unit responsible for personal data protection | open | Operator task |

## Open items
- Fill the operator name, contact, hosting country, retention period and response time.
- Native review of the Vietnamese text.
- Lawyer review of the notice and items 3, 7, 8, 9, 11.
- Card: update the sign-up consent text and link the notice (after review).
