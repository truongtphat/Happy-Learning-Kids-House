---
category: delivery
title: "M21-08 Content: 14 new questions"
status: done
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
| `viet-read-01` | Short answer | Đây là con gì? (con cá) | What animal is this? | **cá**, **con cá** |
| `lang-words-11` | Own words | What do you like to do? | Con thích làm gì? | Sample: I like to swim. |
| `viet-read-03` | Own words | Con thích ăn gì? | What do you like to eat? | Sample: Con thích ăn chuối. |

All pictures exist in the repository. The cow planned for `viet-read-01` had none (only an emoji, which a short answer cannot show), so it became the fish.

## Steps
1. Add the questions with hint and feedback; the 14 lessons get their next version in `catalog.json`.
2. Content rules as tests: the [mix of formats](../../../03-content/lesson-pack-format.md#mix-of-formats-in-a-lesson): at most four formats in a lesson (`lang-words-06` is the one exception), one keyboard answer, and that one last or second last.
3. `author-lesson` skill: which format for which goal; tiles before keyboard.

## Checks
`pnpm --filter @dreamylearn/content validate`, `test`, `build-packs` · `pnpm --filter kids e2e all-lessons` for the 14 lessons.

## Report
Built 2026-12-24: one more question, with its feedback, in each of the 14 lessons, always as the last one.

- **For the user, changed from the approved table:** `viet-read-01` asks for the fish instead of the cow, because there is no picture of a cow and M21 makes no new ones.
- **For the user to read, `TODO(review-vi)`:** the hints are new, in both languages; own-words questions have none.

| Lesson | Hint | Tiếng Việt |
|---|---|---|
| `lang-words-13` | Fruits grow on plants. They are often sweet. | Trái cây mọc trên cây và thường có vị ngọt. |
| `lang-words-14` | Wheels are round and they turn. | Bánh xe tròn và quay được. |
| `math-compare-02` | Start at 5 and count up. | Con đếm tiếp từ 5 nhé. |
| `lang-words-10` | Animals can move from place to place. | Con vật tự đi lại được. |
| `math-hundred-02` | Look at the tens first. | Con nhìn số chục trước nhé. |
| `viet-letters-01` | Look at the mark above the letter "a". | Con nhìn dấu ở trên chữ "a" nhé. |
| `viet-read-02` | Which animal lives in the water? | Con vật nào sống ở dưới nước? |
| `lang-sounds-02` | Say the word slowly. What do you hear first? | Con đọc chậm từ này. Con nghe âm nào đầu tiên? |
| `math-add-03` | Count up from 7 to 10. | Con đếm tiếp từ 7 đến 10. |
| `math-sub-03` | The tens stay the same. Take away the ones. | Số chục giữ nguyên. Con trừ số đơn vị nhé. |
| `lang-words-12` | It climbs trees and likes bananas. | Con vật này leo cây và thích ăn chuối. |
| `viet-read-01` | It swims in the water. | Con vật này bơi dưới nước. |

- `math-add-03` asks 7 + 3 = 10 twice, as approved: first with choices, at the end with the number pad.
- **Rules as tests** (`seed-rules.test.ts`): at most four formats, typing once and near the end; sums with a blank are calculated; English lessons are checked for Vietnamese letters in every format.
- **Two layout faults found by playing the lessons, fixed here:** with six questions, "Quay lại" broke into two lines on a small phone and took height from the lesson (`LessonRun.tsx`, `ProgressSteps.tsx`); sorting tiles with a picture file were 2 px too high on a phone held sideways (`ItemPicture.tsx`).
- Played in Edge in both languages: the 14 lessons and the 6 others with six questions, all 40 runs pass, on eight screen sizes. Nine of them first timed out while six browsers ran at once (local files took 1 to 3 s) and passed with four. **For the gate: use at most four browsers at a time on this computer.**
- First download 137.21 KB of 138.
