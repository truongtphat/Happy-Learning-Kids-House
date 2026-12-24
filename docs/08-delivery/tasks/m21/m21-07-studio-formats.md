---
category: delivery
title: "M21-07 Studio: choose a format"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-07
milestone: M21
feature: M21-FC
type: build
wave: 8
depends_on: [M21-06]
model: main
owns: [apps/admin/src/]
---

# M21-07 Studio: choose a format

## Goal
Someone who has never seen our names finds the right format.

## Rules
- "Add question" opens a choice of nine formats, each with a small picture, its [name](../../m21-plan.md#new-texts) and one sentence, such as "Put words, letters or a number into a sentence".
- Order: single choice, multiple choice, matching, put in order, sort into groups, fill in the blank, short answer, listen and choose, count.
- The list of questions shows the name, never `fill-blank`.
- Advice, not an error: more than four formats in a lesson ([rule](../../../03-content/lesson-pack-format.md#mix-of-formats-in-a-lesson)); a keyboard answer before the last two questions.
- Short answer explains: "The child's text is not saved. You cannot read it."
- Keyboard and screen reader; the pictures are drawn with our own icons.

## Tests to write
| Test | Asserts |
|---|---|
| `FormatPicker.test.tsx` | all nine from the type list; keyboard; focus goes to the new question |
| `lesson-advice.test.ts` | both pieces of advice; neither stops sending to review |

## Checks
`pnpm --filter admin test`, `build`. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report
Done 2026-12-24. "Add question" opens the nine formats with picture, name and one sentence; choosing one opens the new question with the focus in its first field.

- Tried in Edge at 375, 820 and 1366 px in English and Vietnamese: nothing overflows, axe finds nothing, Tab and Enter are enough.
- **Changed plan:** the advice starts above four formats, not three ([rule](../../../03-content/lesson-pack-format.md#mix-of-formats-in-a-lesson)).
- `lesson-journey.spec.ts` uses the new choice; it needs Docker and runs in the gate.
- The sentence about saving stands under both kinds of short answer, so the help for own words no longer repeats it.
- The list is still called "Activities", and its button now "Add question", as this card says. One word for both would be clearer; that changes approved texts, so it is the user's choice.

New Studio texts for the user to read, `TODO(review-vi)` (names are the approved ones):

| Where | English | Tiếng Việt |
|---|---|---|
| Button | Add question | Thêm câu hỏi |
| Title | Choose a format | Chọn dạng câu hỏi |
| Single choice | Tap the one right answer. | Chạm vào một đáp án đúng. |
| Multiple choice | Tap all the right answers. | Chạm vào tất cả đáp án đúng. |
| Matching | Bring together what belongs together. | Nối những thứ đi với nhau. |
| Put in order | Put words, numbers or steps in the right order. | Xếp từ, số hoặc các bước theo đúng thứ tự. |
| Sort into groups | Put each thing into its group. | Xếp mỗi thứ vào đúng nhóm. |
| Fill in the blank | Put words, letters or a number into a sentence. | Đặt từ, chữ cái hoặc số vào câu. |
| Short answer | Type one or two words, or answer in own words. | Gõ một hoặc hai từ, hoặc tự kể. |
| Listen and choose | Hear a word and tap what it is. | Nghe một từ rồi chạm vào đáp án. |
| Count | Count the things and tap the number. | Đếm rồi chạm vào số đúng. |
| Advice, title | Advice | Gợi ý |
| Advice | This lesson has {{formats}} formats. Children find up to {{max}} easier. | Bài học này có {{formats}} dạng câu hỏi. Tối đa {{max}} dạng thì dễ hơn cho bé. |
| Advice | Activity {{number}}: typing is hard for children. Make it the last or second last question. | Hoạt động {{number}}: gõ chữ khó với bé. Hãy đặt câu này ở cuối hoặc gần cuối. |
| Short answer | The child’s text is not saved. You cannot read it. | Những gì bé gõ không được lưu. Bạn không thể đọc được. |
