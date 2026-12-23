---
category: content
title: "Grade 1 lesson outline (2026–2027)"
status: living
updated: 2026-12-23
related:
  - 03-content/curriculum.md
  - 03-content/curriculum-codes.md
  - 03-content/mvp-lesson-outline.md
  - 08-delivery/roadmap-tasks.md
---

# Grade 1 lesson outline (2026–2027)

57 lessons on top of the 26 of the [MVP outline](mvp-lesson-outline.md), so a first grader finds the topics of the school year: 21 Math, 24 Tiếng Việt, 12 English. Built and read by the user on 2026-12-23. The [content rules](mvp-lesson-outline.md#content-rules) apply to all of them.

## Basis
- For 2026–2027 all schools are reported to use one set of books, *Kết nối tri thức với cuộc sống* (Decision 3588/QĐ-BGDĐT, 26/12/2025), with *Global Success* for English. We found no change to the grade 1 content. The decision and the programme were not read in the original; the topic lists come from a teaching site ([Toán](https://vietjack.com/giao-an/giao-an-toan-lop-1-ket-noi.jsp), [Tiếng Việt](https://vietjack.com/giao-an/giao-an-tieng-viet-lop-1-ket-noi.jsp), [Tiếng Anh](https://vietjack.com/tieng-anh-1-kn/index.jsp)).
- **We follow the topics and their order only.** Texts, exercises, stories and pictures of the books are never copied, and the app does not name or claim to belong to a textbook.

## Math (Math Island)
New levels come after the existing ones: the API's importer recognises a level by its position.

| Level | Lessons |
|---|---|
| `math-l1` Counting (added at the end) | `math-zero-01` Zero · `math-pairs-01` Number pairs |
| `math-l4` Shapes and places | `math-shapes-01` Flat shapes · `math-shapes-02` Shapes put together · `math-solids-01` Cubes and boxes · `math-place-01` Where is it? |
| `math-l5` Numbers to 100 | `math-tens-01` Tens · `math-tens-02` 11 to 20 · `math-hundred-01` Tens and ones · `math-hundred-02` Compare · `math-hundred-03` In order |
| `math-l6` Length | `math-length-01` Longer and shorter · `math-length-02` Centimetres |
| `math-l7` Adding and taking away to 100 (no carrying) | `math-add-04` · `math-add-05` · `math-sub-03` · `math-sub-04` |
| `math-l8` Clock and calendar | `math-clock-01` O'clock · `math-days-01` Days of the week |
| `math-l9` Review | `math-review-01` Numbers to 10 · `math-review-02` The whole year |

## Tiếng Việt (second path on Language Island)
Everything the child reads or answers is Vietnamese, whatever the app language; only instructions follow the app language.

| Level | Lessons |
|---|---|
| `viet-l1` Chữ và dấu | 01 a b c, huyền, sắc · 02 e ê o, hỏi · 03 ô ơ d đ, nặng, ngã · 04 i k h l u ư · 05 ch kh m n · 06 g gi gh nh ng ngh · 07 r s t tr th · 08 ph qu v x y |
| `viet-l2` Vần | 01 ia ua ưa · 02 an…ơn · 03 en…âm · 04 om…um · 05 ai…ưi · 06 ao…ưu · 07 ac…ưc · 08 at…ưt · 09 ap…up · 10 anh…ưng · 11 iê uô ươ · 12 oa…uyêt |
| `viet-l3` Đọc và viết đúng | spelling c/k, g/gh, ng/ngh · words · sentences · short texts |

## English (Language Island)
| Level | Lessons |
|---|---|
| `lang-l3` Sounds (added at the end) | `lang-sounds-03` i–m · `04` n–q · `05` r–v · `06` w–z |
| `lang-l4` More words | `lang-words-07` classroom · `08` toys · `09` bedroom · `10` garden · `11` park · `12` zoo · `13` on the table · `14` street |

## Pictures
- Shapes, clocks, rulers, blocks and positions are drawn by `pnpm --filter @dreamylearn/content draw-figures`. The file name says what is drawn (`fig-clock-3.webp`), so picture and lesson cannot disagree.
- New words start with an emoji until there is art.

## Audio
None yet ([audio and voices](audio-and-voices.md)). Until voices exist, the Tiếng Việt lessons train reading and spelling, not listening.
