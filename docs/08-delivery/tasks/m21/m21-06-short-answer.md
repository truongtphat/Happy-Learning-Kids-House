---
category: delivery
title: "M21-06 Short answer"
status: todo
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
