---
category: content
title: "Curriculum tag codes"
status: draft
updated: 2026-12-17
related:
  - 03-content/curriculum.md
  - 04-architecture/data-model.md
  - 03-content/lesson-pack-format.md
---

# Curriculum tag codes

Codes for the `curriculum_tag.code` column (framework `vn-gdpt-2018` or `cambridge-yle`), covering only Level 1 Language and Math. See [curriculum](curriculum.md) for the decision.

**Neither framework publishes short lesson codes.** Both are written as topics, so the codes below are **project codes**: stable, readable ids that point at an official topic. Never rename a code once a lesson uses it.

## Verification status

| Framework | Source read | Status |
|---|---|---|
| Cambridge Pre A1 Starters | Official [Starters, Movers and Flyers wordlists (2025)](https://www.cambridgeenglish.org/Images/506166-starters-movers-flyers-word-list-2025.pdf): Starters alphabetic list and thematic list read in full | verified |
| Vietnam GDPT 2018 Math, grade 1 | Circular 32/2018/TT-BGDĐT. Its full text could not be fetched (the mirror page is paywalled; the CDN was unreachable). Strand names are confirmed; the grade 1 topic names below are written from knowledge of the programme | **unverified** |

**To do (user or next agent):** open Circular 32/2018/TT-BGDĐT (Math, "Nội dung giáo dục", Lớp 1) on the Ministry's site and confirm each `unverified` row, then change its status to `verified`.

## Cambridge Pre A1 Starters (`cambridge-yle`)

Subject `language`, level `pre-a1-starters`. Topics are the thematic groups in the official list; the A–Z list also states that candidates write the letters of the alphabet and numbers 1–20.

| Code | Description (EN) | Mô tả (VI) | Level 1 use | Status |
|---|---|---|---|---|
| `YLE-STA-ALPHABET` | Understand and write the letters of the alphabet | Nhận biết và viết các chữ cái | Letters A–Z | verified |
| `YLE-STA-NUMBERS-1-20` | Understand and write numbers 1–20 | Nhận biết và viết các số 1–20 | Number words | verified |
| `YLE-STA-ANIMALS` | Starters topic: Animals (cat, dog, fish, bird, frog, …) | Chủ đề động vật | First words | verified |
| `YLE-STA-COLOURS` | Starters topic: Colours (red, blue, green, yellow, …) | Chủ đề màu sắc | First words | verified |
| `YLE-STA-FAMILY-FRIENDS` | Starters topic: Family and friends (mum, dad, sister, brother, …) | Chủ đề gia đình và bạn bè | First words | verified |
| `YLE-STA-BODY-FACE` | Starters topic: The body and the face (arm, ear, eye, head, …) | Chủ đề cơ thể và khuôn mặt | First words (optional) | verified |
| `YLE-STA-FOOD-DRINK` | Starters topic: Food and drink (apple, banana, bread, milk, …) | Chủ đề đồ ăn thức uống | First words (optional) | verified |

Letter **sounds** have no Starters entry of their own (the list covers words and letters, not phonics). Sound lessons carry `YLE-STA-ALPHABET` only.

## Vietnam GDPT 2018 Math, grade 1 (`vn-gdpt-2018`)

Subject `math`, level `grade-1`. Strands confirmed from the programme: "Số, Đại số và Một số yếu tố giải tích", "Hình học và Đo lường", "Thống kê và Xác suất". Grade 1 numbers and operations sit in the first strand.

| Code | Description (EN) | Mô tả (VI) | Level 1 use | Status |
|---|---|---|---|---|
| `GDPT-M1-NUM-COUNT-10` | Count, read and write numbers up to 10 | Đếm, đọc, viết các số trong phạm vi 10 | Counting 1–10 | unverified |
| `GDPT-M1-NUM-RECOGNISE-10` | Recognise numbers up to 10 and match them to quantities | Nhận biết số và lượng trong phạm vi 10 | Number recognition | unverified |
| `GDPT-M1-NUM-COMPARE-10` | Compare numbers up to 10: more, fewer, equal (>, <, =) | So sánh các số trong phạm vi 10 | Comparing | unverified |
| `GDPT-M1-NUM-ORDER-10` | Put numbers up to 10 in order | Sắp xếp thứ tự các số trong phạm vi 10 | Comparing (optional) | unverified |
| `GDPT-M1-ADD-10` | Addition within 10 | Phép cộng trong phạm vi 10 | Simple addition | unverified |
| `GDPT-M1-SUB-10` | Subtraction within 10 (take away) | Phép trừ trong phạm vi 10 | Taking away | unverified |

## Coverage of Level 1 topics

| Level 1 topic ([curriculum](curriculum.md)) | Codes |
|---|---|
| Language: letters A–Z | `YLE-STA-ALPHABET` |
| Language: letter sounds | `YLE-STA-ALPHABET` |
| Language: first words (animals, colours, family, numbers) | `YLE-STA-ANIMALS`, `YLE-STA-COLOURS`, `YLE-STA-FAMILY-FRIENDS`, `YLE-STA-NUMBERS-1-20` |
| Math: counting 1–10 | `GDPT-M1-NUM-COUNT-10` |
| Math: comparing (more/less) | `GDPT-M1-NUM-COMPARE-10` |
| Math: number recognition | `GDPT-M1-NUM-RECOGNISE-10` |
| Math: simple addition within 10 | `GDPT-M1-ADD-10` |
| Math: taking away within 10 (extra) | `GDPT-M1-SUB-10` |

## Rules

- Descriptions are short and original; they point at the official topic and do not copy it.
- A lesson lists every code that applies, and at least one per framework where the framework covers it.
- New codes follow the patterns above and are added here first, then to the catalog seed.

## Sources

Used to choose topics and codes (searched 2026-12-17). Only the first was read in full; none were copied.

- Cambridge English, [Pre A1 Starters, A1 Movers and A2 Flyers wordlists (2025)](https://www.cambridgeenglish.org/Images/506166-starters-movers-flyers-word-list-2025.pdf): official Starters A–Z list, thematic topics, letters and numbers 1–20. Linked from the [Starters preparation page](https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/starters/preparation/).
- Ministry of Education and Training, Circular 32/2018/TT-BGDĐT (GDPT 2018 Math), seen through the [Hoatieu mirror](https://hoatieu.vn/bieu-mau/chuong-trinh-giao-duc-pho-thong-mon-toan-1266): strand names only, the grade 1 text is paywalled.
- Topic order for grade 1 math (numbers to 10, then adding and taking away within 10), as in teaching plans: [Hoatieu, Kết nối tri thức plan](https://hoatieu.vn/mau-phan-phoi-chuong-trinh-toan-lop-1-bo-sach-ket-noi-tri-thuc-voi-cuoc-song-202963), [Vietjack, Cánh diều lesson plans](https://vietjack.com/giao-an/giao-an-toan-lop-1-canh-dieu.jsp), [Vietjack, Chân trời sáng tạo lesson plans](https://vietjack.com/giao-an/giao-an-toan-lop-1-chan-troi.jsp). These are third-party sites, not ministry documents; no official 2026–2027 change to the content was found.
