---
category: delivery
title: "M21-03 Multiple choice"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-03
milestone: M21
feature: M21-FB
type: build
wave: 4
depends_on: [M21-02]
model: main
owns: [packages/lesson-schema/, apps/kids/src/, apps/admin/src/, content/src/, apps/kids/e2e/, api/src/DreamyLearn.Api/Features/Lessons/]
---

# M21-03 Multiple choice

## Goal
The format works from the Studio to the child, as in the [prototype](../../../02-brand/question-types-prototype/index.html).

## Data
```ts
{ type: 'multi-choice', choices: Choice[] }   // 3 to 6; at least 2 `correct`, at least 1 not
// answer: string[] (ids)
```

## Rules
- Right when all right ones and no wrong one are chosen. "Check" works from one chosen tile on.
- After a wrong try: wrong ones are marked, else "One more to find!". The choice stays, the child only changes it.
- A square on each tile (`aria-pressed`) shows that several can be chosen. `ChoiceGrid` gets this as a mode; single choice looks as before.
- Two columns on phones, so a long word such as "watermelon" fits.
- Tap, drag (where shown) and keyboard. Targets ≥ 56 px, answers in one text size. After a right answer everything is locked.

## Files
Definition (M21-01), view in `apps/kids/src/features/activities/`, form in `apps/admin/src/features/editor/forms/`, texts, `solve.ts`, the generated list (M21-02).

## Tests to write
| Test | Asserts |
|---|---|
| `answer.test.ts` | all, one missing, one too many, only wrong ones, any order |
| `MultiChoiceView.test.tsx` | choose and undo; marks; help text with the right number |
| `<Form>.test.tsx` | add, change, remove; limits; every check has a plain sentence |
| `e2e/formats.spec.ts` (add) | phone upright and sideways, iPad, computer; English and Vietnamese; keyboard only; no accessibility fault |

## Checks
`pnpm test` · `pnpm --filter kids build`, `size` ≤ 138 KB · `ux-review` skill in EN and VI. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Technical docs
[Lesson format](../../../03-content/lesson-pack-format.md): fields and rule. Texts of the format in both languages.

## Report
Done 2026-12-24. As in the prototype. Five or six tiles are lower on a phone held sideways, so two rows fit without scrolling. `ChoiceTiles` is shared by single and multiple choice; a format can say what helps after a wrong try (`retryHelp`), the player has the sentences. `e2e/formats.spec.ts` plays every good example on eight screen sizes in both languages, with keyboard and accessibility checks. New Studio texts, not in the plan, for the user to read: "Use 3 to 6 choices: at least two right ones and one wrong." / "Dùng từ 3 đến 6 lựa chọn: ít nhất hai đúng và một sai."; "Pick at least two correct answers" / "Hãy chọn ít nhất hai đáp án đúng"; "Leave at least one wrong answer" / "Hãy để lại ít nhất một đáp án sai".

The first version of `formats.spec.ts` played all examples in one test, close to the 60 s limit, and failed once in the last run before the commit; it is now one test per example.
