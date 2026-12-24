---
category: delivery
title: "M21 plan: more question formats"
status: decided
updated: 2026-12-24
related:
  - 01-product/question-types-spec.md
  - 03-content/lesson-pack-format.md
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
---


# M21 plan: more question formats

**The user decided on 2026-12-24:** tiles and number pad are the normal way to answer, the keyboard only for short answers; questions in the child's own words, never saved; built after M20, before M14. **Approved on 2026-12-24 ([M21-00](tasks/m21/m21-00-approve-plan.md)).**

## Goal
Four new formats, and a system in which the next one is easy: [proposal](../01-product/question-types-spec.md), [prototype](../02-brand/question-types-prototype/index.html).

| Deliverable | Card |
|---|---|
| Each format is defined in one place; the first five moved without a visible change | M21-01 |
| The API reads a generated list; an older app explains that it needs an update | M21-02 |
| `multi-choice`, `sort-groups`, `fill-blank`, `short-answer` | M21-03 to M21-06 |
| The author chooses a format from pictures | M21-07 |
| 14 new questions in 14 lessons | M21-08 |

**No migration.** The gate checks that the database is unchanged.

## Order of work
| Wave | Cards |
|---|---|
| 1 | M21-00 your approval |
| 2 | M21-01 one definition per format |
| 3 | M21-02 generated list, older apps |
| 4 | M21-03 multiple choice |
| 5 | M21-04 sorting into groups |
| 6 | M21-05 fill in the blank |
| 7 | M21-06 short answer |
| 8 | M21-07 Studio: choose a format · M21-08 content |
| 9 | M21-TA gate |
| 10–11 | M21-09 security review · M21-10 milestone review |

The formats follow one after the other because all touch the same lists and text files.

## Changed since the proposal
**An older app is told when it opens the lesson, not by the catalog.** The catalog is made without reading lesson content, so listing formats there would need a new database column. The lesson file already says it.

**A lesson has at most four formats, not three** (the user, 2026-12-24). 7 of the 14 new questions are the fourth format of their lesson, and 10 of today's lessons already had more than three.

## New texts
Approved by the user on 2026-12-24 with the plan.

| Where | English | Tiếng Việt |
|---|---|---|
| Multiple choice, one missing | One more to find! | Còn 1 cái nữa! |
| Multiple choice, several missing | {{count}} more to find! | Còn {{count}} cái nữa! |
| Wrong ones marked | Look at the marked ones again. | Con xem lại cái được đánh dấu nhé. |
| Only marks wrong | Almost! Look at the marks above the letters. | Gần đúng rồi! Con xem lại dấu nhé. |
| Field for an answer | Your answer | Câu trả lời của con |
| Own words: button | Done | Xong |
| Own words: afterwards | Thank you for telling me! | Cảm ơn con đã kể nhé! |
| Own words: sample | Here is one answer. Yours can be different. | Đây là một câu trả lời. Câu của con có thể khác. |
| Number pad | Delete | Xóa |
| Empty blank (screen reader) | Empty place | Chỗ trống |
| Older app | This lesson needs the newest app. | Bài học này cần phiên bản mới nhất. |
| Older app: button | Update | Cập nhật |
| Studio, names | Single choice · Multiple choice · Matching · Put in order · Sort into groups · Fill in the blank · Short answer · Listen and choose · Count | Chọn một · Chọn nhiều · Nối cặp · Sắp thứ tự · Xếp nhóm · Điền vào chỗ trống · Trả lời ngắn · Nghe và chọn · Đếm |

The new questions are in [M21-08](tasks/m21/m21-08-content.md#new-questions).

## Out of scope
Saving or showing a child's text to anyone, spelling correction, speaking an answer, handwriting, formats from outside, changing today's 398 questions, new pictures.

## Effect on other plans
- **M14** starts after M21. Its record counts `answered` events; own-words questions send none, so nothing there changes.
- **M16-02** checks nine formats instead of five; it uses the examples of M21-01.
- **M15, M17** unchanged; M17 can draft the new formats.

## Risks
| Risk | Answer |
|---|---|
| M21-01 touches every question | Own commits without any behavior change; all 83 lessons play before and after |
| The keyboard hides the question or corrects the child | Field directly under the question; tried by you on a real phone and iPad before the merge |
| A right answer counts as wrong | Several accepted answers, preview, pilot question |
| Player grows | Views are loaded when needed; first download stays ≤ 138 KB |
