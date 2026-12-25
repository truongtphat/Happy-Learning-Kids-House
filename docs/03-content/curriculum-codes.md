---
category: content
title: "Curriculum tag codes"
status: draft
updated: 2026-12-25
related:
  - 03-content/curriculum.md
  - 04-architecture/data-model.md
  - 03-content/lesson-pack-format.md
---

# Curriculum tag codes

Codes for the `curriculum_tag.code` column (framework `vn-gdpt-2018` or `cambridge-yle`), covering the Language and Math lessons. See [curriculum](curriculum.md) for the decision.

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
| `YLE-STA-SCHOOL` | Starters topic: School (book, pen, ruler, …) | Chủ đề trường học | Grade 1 words | verified |
| `YLE-STA-TOYS` | Starters topic: Toys (ball, doll, robot, …) | Chủ đề đồ chơi | Grade 1 words | verified |
| `YLE-STA-HOME` | Starters topic: The home (bed, door, clock, …) | Chủ đề ngôi nhà | Grade 1 words | verified |
| `YLE-STA-WORLD` | Starters topic: The world around us (tree, flower, sun, …) | Chủ đề thế giới quanh ta | Grade 1 words | verified |
| `YLE-STA-SPORTS` | Starters topic: Sports and leisure (run, swim, sing, …) | Chủ đề thể thao và giải trí | Grade 1 words | verified |
| `YLE-STA-TRANSPORT` | Starters topic: Transport (bus, train, plane, …) | Chủ đề phương tiện đi lại | Grade 1 words | verified |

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
| `GDPT-M1-NUM-PAIRS-10` | Split numbers up to 10 into two parts | Tách và gộp các số trong phạm vi 10 | Number pairs | unverified |
| `GDPT-M1-GEO-FLAT` | Flat shapes: circle, square, triangle, rectangle | Hình tròn, hình vuông, hình tam giác, hình chữ nhật | Shapes | unverified |
| `GDPT-M1-GEO-SOLID` | Solid shapes: cube and rectangular box | Khối lập phương, khối hộp chữ nhật | Shapes | unverified |
| `GDPT-M1-GEO-PLACE` | Positions: on, under, left, right, in front, behind, between | Vị trí: trên, dưới, trái, phải, trước, sau, giữa | Places | unverified |
| `GDPT-M1-NUM-100` | Count, read and write numbers up to 100; tens and ones | Đếm, đọc, viết các số đến 100; chục và đơn vị | Numbers to 100 | unverified |
| `GDPT-M1-NUM-COMPARE-100` | Compare numbers up to 100 | So sánh các số trong phạm vi 100 | Numbers to 100 | unverified |
| `GDPT-M1-NUM-ORDER-100` | Put numbers up to 100 in order | Sắp xếp thứ tự các số trong phạm vi 100 | Numbers to 100 | unverified |
| `GDPT-M1-LENGTH` | Compare lengths: longer, shorter | So sánh độ dài: dài hơn, ngắn hơn | Length | unverified |
| `GDPT-M1-LENGTH-CM` | Measure in centimetres | Đo độ dài theo xăng-ti-mét | Length | unverified |
| `GDPT-M1-ADD-100` | Addition within 100, no carrying | Phép cộng không nhớ trong phạm vi 100 | Adding to 100 | unverified |
| `GDPT-M1-SUB-100` | Subtraction within 100, no borrowing | Phép trừ không nhớ trong phạm vi 100 | Taking away to 100 | unverified |
| `GDPT-M1-TIME-CLOCK` | Read o'clock times | Xem giờ đúng trên đồng hồ | Clock | unverified |
| `GDPT-M1-TIME-WEEK` | Days of the week and the calendar | Các ngày trong tuần, xem lịch | Calendar | unverified |

## Vietnam GDPT 2018 Tiếng Việt, grade 1 (`vn-gdpt-2018`)

Subject `vietnamese` (part of the programme "Ngữ văn"), grade 1. Topics seen in summaries of Circular 32/2018 and in teaching plans; the original text was not read.

| Code | Description (EN) | Mô tả (VI) | Use | Status |
|---|---|---|---|---|
| `GDPT-V1-LETTERS` | Read the letters and sounds, also ch, gh, ngh and similar | Đọc chữ cái và âm, cả ch, gh, ngh … | Letters | unverified |
| `GDPT-V1-TONES` | Read the five tone marks | Đọc các dấu thanh | Letters | unverified |
| `GDPT-V1-RHYMES` | Read rhymes (vần), such as an, ôm, uyên | Đọc các vần, như an, ôm, uyên | Rhymes | unverified |
| `GDPT-V1-WORDS` | Read words and match them to pictures | Đọc từ và nối với hình | Rhymes, reading | unverified |
| `GDPT-V1-SPELLING` | Spelling: c or k, g or gh, ng or ngh; capital letters | Chính tả: c/k, g/gh, ng/ngh; viết hoa | Spelling | unverified |
| `GDPT-V1-READ` | Read and understand sentences and short texts | Đọc hiểu câu và đoạn ngắn | Reading | unverified |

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
- New codes follow the patterns above and are added here first, then with a name in both languages to `content/goals.json`. `import-catalog` brings them into the database, also without a lesson.
- The Studio offers goals by name when a lesson is written, and AI tools see those with the fewest lessons first. A lesson can be sent to review only with a goal we know.

## Sources

Used to choose topics and codes (searched 2026-12-17). Only the first was read in full; none were copied.

- Cambridge English, [Pre A1 Starters, A1 Movers and A2 Flyers wordlists (2025)](https://www.cambridgeenglish.org/Images/506166-starters-movers-flyers-word-list-2025.pdf): official Starters A–Z list, thematic topics, letters and numbers 1–20. Linked from the [Starters preparation page](https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/starters/preparation/).
- Ministry of Education and Training, Circular 32/2018/TT-BGDĐT (GDPT 2018 Math), seen through the [Hoatieu mirror](https://hoatieu.vn/bieu-mau/chuong-trinh-giao-duc-pho-thong-mon-toan-1266): strand names only, the grade 1 text is paywalled.
- Topic order for grade 1 math (numbers to 10, then adding and taking away within 10), as in teaching plans: [Hoatieu, Kết nối tri thức plan](https://hoatieu.vn/mau-phan-phoi-chuong-trinh-toan-lop-1-bo-sach-ket-noi-tri-thuc-voi-cuoc-song-202963), [Vietjack, Cánh diều lesson plans](https://vietjack.com/giao-an/giao-an-toan-lop-1-canh-dieu.jsp), [Vietjack, Chân trời sáng tạo lesson plans](https://vietjack.com/giao-an/giao-an-toan-lop-1-chan-troi.jsp). These are third-party sites, not ministry documents; no official 2026–2027 change to the content was found.
