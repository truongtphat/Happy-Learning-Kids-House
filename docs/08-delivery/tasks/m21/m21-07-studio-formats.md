---
category: delivery
title: "M21-07 Studio: choose a format"
status: todo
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
- Advice, not an error: more than three formats in a lesson; a keyboard answer before the last two questions.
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
