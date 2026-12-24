---
category: delivery
title: "M21-06 Short answer"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-06
milestone: M21
feature: M21-FB
type: build
wave: 7
depends_on: [M21-05]
model: main
owns: [packages/lesson-schema/, apps/kids/src/, apps/admin/src/, content/src/, apps/kids/e2e/, api/src/DreamyLearn.Api/Features/Lessons/]
---

# M21-06 Short answer

## Goal
The format works from the Studio to the child, as in the [prototype](../../../02-brand/question-types-prototype/index.html).

## Data
```ts
{ type: 'short-answer', image?: string,
  accepted?: { en: string[]; vi?: string[] },   // 1 to 8, up to 40 letters each
  sample?: LocalizedText }                      // instead: own words
// answer: string
```

## Rules
- Exactly one of `accepted` and `sample`. A lesson needs at least one question that is not "own words", else it has no stars.
- `clean-answer.ts` (pure): NFC, lowercase, one space between words, no `.` `!` `?` at the end; the place of a tone mark in a syllable does not matter (`hòa` = `hoà`). Another or missing mark is wrong; then the help says so.
- Own words: "Done" instead of "Check", then the sample. Counts as `skipped` in `scoreLesson`. **No `answered` event.**
- **The text lives only in the state of the screen.** Never in an event, IndexedDB, metrics, an address, a log or an error message. It is gone with the next question.
- Field: `autocomplete="off"`, `autocorrect="off"`, `spellcheck={false}`, at most 40 letters, own words 120. Enter checks. No form is sent.
- The field stands directly under the question. While the keyboard is open, question, field and button stay visible: size from `visualViewport`.
- Used in lessons as the last or second last question, once per lesson (content rule).
- Tap, drag (where shown) and keyboard. Targets ≥ 56 px, answers in one text size. After a right answer everything is locked.

## Files
Definition (M21-01), view in `apps/kids/src/features/activities/`, form in `apps/admin/src/features/editor/forms/`, texts, `solve.ts`, the generated list (M21-02).

## Tests to write
| Test | Asserts |
|---|---|
| `clean-answer.test.ts` | capitals, spaces, stop, `hòa`/`hoà`, `dê`/`de`/`đê`, both ways a computer stores `ê` |
| `ShortAnswerView.test.tsx` | Enter, help for marks, own words with sample |
| `LessonRun.test.tsx` (add) | own words: no event, no effect on stars; **the typed text is in no event, no storage, no metric** |
| `<Form>.test.tsx` | add, change, remove; limits; every check has a plain sentence |
| `e2e/formats.spec.ts` (add) | phone upright and sideways, iPad, computer; English and Vietnamese; keyboard only; no accessibility fault |

## Checks
`pnpm test` · `pnpm --filter kids build`, `size` ≤ 138 KB · `ux-review` skill in EN and VI. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Technical docs
[Lesson format](../../../03-content/lesson-pack-format.md): fields and rule. Texts of the format in both languages.

## Report
Done 2026-12-24. As in the prototype.

- **Own words leave no trace.** The player skips the event, the metric and the star. `LessonRun.test.tsx` checks every call; `e2e/own-words.spec.ts` plays such a question in the real app and searches all browser storage, requests, console messages and the address for the text.
- **Keyboard:** `use-keyboard-room.ts` gives the lesson the height that is still visible; on a phone held sideways the top bar steps aside. `e2e/keyboard-room.spec.ts` only imitates a keyboard by its height. **A real phone and iPad must still be tried by the user before the merge** ([plan](../../m21-plan.md#risks)).
- **Added limit:** a sample answer has at most 60 letters; longer ones do not fit a phone held sideways.
- The lesson check refuses a lesson of only own words. Enter checks an answer once, also when pressed again.
- First download 137.22 KB of 138.

New Studio texts, not in the plan, for the user to read (all are under `editor.answers` and `editor.checks` in the text files):

| Where | English | Tiếng Việt |
|---|---|---|
| Kind | There is a right answer | Có đáp án đúng |
| Kind | Own words, no right or wrong | Bé tự kể, không có đúng sai |
| Help, right answer | Children type one or two words. List every answer that is right, for example with and without “a”. Capitals and a full stop do not matter; Vietnamese marks do. | Bé gõ một hoặc hai từ. Hãy liệt kê mọi đáp án đúng, ví dụ “dê” và “con dê”. Không phân biệt chữ hoa và dấu chấm cuối câu, nhưng dấu tiếng Việt phải đúng. |
| Help, own words | Children write freely and then see your possible answer. What they write is never saved. It does not count for stars. | Bé viết tự do rồi xem câu trả lời mẫu của bạn. Những gì bé viết không bao giờ được lưu. Câu này không tính sao. |
| Check | Add a question with a right answer. Own words do not earn stars. | Hãy thêm một câu hỏi có đáp án đúng. Câu tự kể không được tính sao. |

Browser tests ran in the installed Edge, not in Playwright's Chromium. The API tests that need Docker were not run; they are in the gate.
