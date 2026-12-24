---
category: delivery
title: "M21-08 Content: 14 new questions"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-08
milestone: M21
feature: M21-FC
type: build
wave: 8
depends_on: [M21-06]
model: main
owns: [content/, .claude/skills/author-lesson/]
---

# M21-08 Content: 14 new questions

## Goal
Children meet each new format in lessons that exist, without a longer day: one more question in 14 lessons, at most six in each.

## New questions
Right answers in **bold**. In language lessons the second column is not shown to children. Vietnamese is `TODO(review-vi)`.

| Lesson | Format | Question | Other language | Answers |
|---|---|---|---|---|
| `lang-words-13` | Multiple choice | Tap all the fruits. | Chạm vào tất cả trái cây. | **apple**, **banana**, rice, egg |
| `lang-words-14` | Multiple choice | Which ones have wheels? | Cái nào có bánh xe? | **bus**, **car**, **bike**, boat |
| `math-compare-02` | Multiple choice | Tap all numbers bigger than 5. | Chạm vào các số lớn hơn 5. | 3, **6**, **8**, 4 |
| `lang-words-10` | Groups | Put each one in its group. | Xếp vào đúng nhóm. | Animals: bird, frog. Plants: flower, tree |
| `math-hundred-02` | Groups | Put each number in its group. | Xếp mỗi số vào đúng nhóm. | Less than 50 / Bé hơn 50: 23, 48. More than 50 / Lớn hơn 50: 71, 90 |
| `viet-letters-01` | Groups | Xếp tiếng vào đúng dấu. | Sort the words by their mark. | Dấu huyền: bà, cà. Dấu sắc: cá |
| `viet-read-02` | Blank, words | Chọn từ đúng: Con {cá} bơi dưới nước. | Choose the right word: The {fish} swims in the water. | **cá**, gà, mèo |
| `lang-sounds-02` | Blank, letters | Which letter is missing? {h}at (picture) | Còn thiếu chữ nào? | **h**, g, f |
| `math-add-03` | Blank, number | Which number is missing? 7 + {3} = 10 | Còn thiếu số nào? | **3** |
| `math-sub-03` | Blank, number | Which number is missing? 28 − 5 = {23} | Còn thiếu số nào? | **23** |
| `lang-words-12` | Short answer | What animal is this? (monkey) | Đây là con gì? | **monkey**, **a monkey** |
| `viet-read-01` | Short answer | Đây là con gì? (con bò) | What animal is this? | **bò**, **con bò** |
| `lang-words-11` | Own words | What do you like to do? | Con thích làm gì? | Sample: I like to swim. |
| `viet-read-03` | Own words | Con thích ăn gì? | What do you like to eat? | Sample: Con thích ăn chuối. |

All pictures exist in these lessons.

## Steps
1. Add the questions with hint and feedback; the 14 lessons get their next version in `catalog.json`.
2. Content rules as tests: the [mix of formats](../../../03-content/lesson-pack-format.md#mix-of-formats-in-a-lesson): at most four formats in a lesson (`lang-words-06` is the one exception), one keyboard answer, and that one last or second last.
3. `author-lesson` skill: which format for which goal; tiles before keyboard.

## Checks
`pnpm --filter @dreamylearn/content validate`, `test`, `build-packs` · `pnpm --filter kids e2e all-lessons` for the 14 lessons.

## Report
