---
category: delivery
title: "M21-05 Fill in the blank"
status: todo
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
