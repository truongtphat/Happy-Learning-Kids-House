---
category: delivery
title: "M21-05 Fill in the blank"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-05
milestone: M21
feature: M21-FB
type: build
wave: 6
depends_on: [M21-04]
model: main
owns: [packages/lesson-schema/, apps/kids/src/, apps/admin/src/, content/src/, apps/kids/e2e/, api/src/DreamyLearn.Api/Features/Lessons/]
---

# M21-05 Fill in the blank

## Goal
The format works from the Studio to the child, as in the [prototype](../../../02-brand/question-types-prototype/index.html).

## Data
```ts
{ type: 'fill-blank', input: 'words' | 'letters' | 'number',
  image?: string,
  text: ItemLabel,                                     // "The {b1} can fly."
  blanks: { id: string; answer: ItemLabel }[],         // 1 to 3
  extra?: ItemLabel[] }                                // wrong tiles; 2 to 6 tiles in all
// answer: Record<blankId, string>
```

## Rules
- Each blank is in the text exactly once, **in each language**; the order may differ between languages.
- `words`, `letters`: tiles by tap or drag. Compared by text, so two equal tiles may swap. `letters`: each tile is one letter with its marks (`è`).
- `number`: 0 to 999, own number pad, also the keys of a keyboard; one blank. `012` counts as 12. No `extra`.
- No typing into `words` and `letters`: decision of 2026-12-24.
- A screen reader reads the sentence with "empty place", then the filled word.
- In the Studio the author marks a word in the sentence and taps "Make it a blank".
- Tap, drag (where shown) and keyboard. Targets ≥ 56 px, answers in one text size. After a right answer everything is locked.

## Files
Definition (M21-01), view in `apps/kids/src/features/activities/`, form in `apps/admin/src/features/editor/forms/`, texts, `solve.ts`, the generated list (M21-02).

## Tests to write
| Test | Asserts |
|---|---|
| `schema.test.ts` | blank missing, twice, unknown; only in one language; too many tiles; letters with two characters; number out of range |
| `answer.test.ts` | right, swapped equal tiles, wrong, `012` |
| `FillBlankView.test.tsx` | tap, drag, take back, number pad, reading for screen readers |
| `<Form>.test.tsx` | add, change, remove; limits; every check has a plain sentence |
| `e2e/formats.spec.ts` (add) | phone upright and sideways, iPad, computer; English and Vietnamese; keyboard only; no accessibility fault |

## Checks
`pnpm test` · `pnpm --filter kids build`, `size` ≤ 138 KB · `ux-review` skill in EN and VI. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Technical docs
[Lesson format](../../../03-content/lesson-pack-format.md): fields and rule. Texts of the format in both languages.

## Report
Done 2026-12-24. As in the prototype.

- **The answer check now knows the language of the question** (`isCorrect(activity, answer, language)`). Tiles are compared by text, and a wrong tile in one language can be the right word of the other. The tests of the older formats pass the language; what they expect is unchanged.
- **Limit found:** three blanks and six long words do not fit a phone held sideways (four rows of 56 px); the lesson then scrolls. The Studio asks for a short sentence. Three blanks and six short words fit every screen.
- In the Studio a blank shows as `{b1}` in the sentence. A blank that is removed gives its word back. Marking a word in each language makes one blank.
- `e2e/drag.spec.ts` also drags a word into a blank, with mouse and finger. First download 137.07 KB.

New Studio texts, not in the plan, for the user to read (all are under `editor.blanks` and `editor.checks` in the text files):

| Where | English | Tiếng Việt |
|---|---|---|
| Help for the sentence | Write the whole sentence, mark a word or letter in it, and make it a blank. | Viết cả câu, bôi đen một từ hoặc chữ cái, rồi biến nó thành chỗ trống. |
| Button | Make it a blank | Biến thành chỗ trống |
| Choice of input | Children answer with: Words, Letters, A number | Bé trả lời bằng: Từ, Chữ cái, Số |
| Wrong tiles | Add wrong tile | Thêm thẻ sai |
| Check | Each blank must be in the sentence once, in every language | Mỗi chỗ trống phải có trong câu đúng một lần, ở mọi ngôn ngữ |
| Check | Use 2 to 6 tiles: the answers and the wrong ones together | Dùng từ 2 đến 6 thẻ, tính cả đáp án và thẻ sai |
| Check | Each tile must be one letter | Mỗi thẻ chỉ có một chữ cái |
| Check | The answer must be a number from 0 to 999 | Đáp án phải là số từ 0 đến 999 |

Browser tests ran in the installed Edge, not in Playwright's Chromium. The API tests that need Docker were not run; they are in the gate.
