---
category: delivery
title: "M20-04 Kids: question and answers in one language"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-04
milestone: M20
feature: M20-FC
type: build
wave: 2
depends_on: [M20-00]
model: main
owns: [apps/kids/src/, apps/kids/e2e/, apps/kids/e2e-demo/]
---

# M20-04 Kids: question and answers in one language

## Goal
In a lesson that teaches a language, the question is in that language too. A help button shows it in the child's own language ([rule](../../../03-content/bilingual-model.md#questions-and-answers)).

## Which text follows what
| Text | Language |
|---|---|
| Question, hint, "Great job!" and "Let's try again!" of the lesson, their sound | the lesson's (`contentLanguage()`) |
| Help | the child's |
| Buttons, "Hint:", lesson titles, help texts of the activities, messages for screen readers | the child's |

Math and other subjects: the lesson's language **is** the child's, so nothing changes and there is no help button.

## Files
| File | Change |
|---|---|
| `lesson-player/LessonRun.tsx` | question, sound, hint and feedback use the lesson's language |
| `lesson-player/QuestionHelp.tsx` | button and text |
| `lesson-player/LessonFrame.tsx`, `SceneLessonFrame.tsx` | place for Listen and Help together |
| `island/prefetch-next.ts` | downloads the sound of the lesson's language; the child's only for the help |

## Rules
- The button appears only when both languages differ and the texts are not the same. At least 56 px, icon and `aria-label` from `lesson.help`, `aria-expanded`.
- A tap shows the question in the child's language below it, at least 20 px, and plays its sound if there is one. When the hint is visible, the help shows the hint too. Closed again with the next question.
- Using help is free: no fewer stars, nothing recorded, no remark.
- Each text carries `lang`, so screen readers speak it correctly.
- No help from English to English: a child with English in an English lesson sees no button.
- The answers never move when help opens. If the card has no room, the text scrolls inside it.

## Tests to write
| Test file | Asserts |
|---|---|
| `LessonRun.test.tsx` (add) | the four pairs of child and lesson language, and Math in both: question, hint, feedback, sound, `lang` |
| `QuestionHelp.test.tsx` | shown or not; opens, closes at the next question; hint; keyboard |
| `prefetch-next.test.ts` (add) | which sound is fetched |
| `e2e/one-language.spec.ts` | Vietnamese child in an English lesson and the other way round, offline; smallest phone upright and sideways without overflow |

## Checks
- `pnpm --filter kids test`, `build`, `size` ≤ 138 KB; `ux-review` skill in EN and VI.
- `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report
