---
category: delivery
title: "M20-04 Kids: question and answers in one language"
status: done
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
In a lesson that teaches a language, the question is in that language too. There is no help button in the child's language ([rule](../../../03-content/bilingual-model.md#questions-and-answers)).

## Which text follows what
| Text | Language |
|---|---|
| Question, hint, "Great job!" and "Let's try again!" of the lesson, their sound | the lesson's (`contentLanguage()`) |
| Buttons, "Hint:", lesson titles, help texts of the activities, messages for screen readers | the child's |

Math and other subjects: the lesson's language **is** the child's, so nothing changes.

## Files
| File | Change |
|---|---|
| `lesson-player/LessonRun.tsx` | question, sound, hint and feedback use the lesson's language |
| `island/prefetch-next.ts` | downloads only the sound of the lesson's language |

## Rules
- Each text carries `lang`, so screen readers speak it correctly.
- The hint after a wrong answer works as today, in the lesson's language.

## Tests to write
| Test file | Asserts |
|---|---|
| `LessonRun.test.tsx` (add) | the four pairs of child and lesson language, and Math in both: question, hint, feedback, sound, `lang` |
| `prefetch-next.test.ts` (add) | which sound is fetched |
| `e2e/one-language.spec.ts` | Vietnamese child in an English lesson and the other way round, offline; smallest phone upright and sideways without overflow |

## Checks
- `pnpm --filter kids test`, `build`, `size` ≤ 138 KB; `ux-review` skill in EN and VI.
- `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report

Done 2026-12-24.
- One value, `contentLanguage()`, now drives question, hint, feedback, their sound and `lang`. Buttons and "Hint:" follow the child. Only the lesson's sound is downloaded ahead, so islands need less data.
- `BottomBar` accepts marked-up text, so the message can carry its language.
- Two tests expected the old rule (Vietnamese question in an English lesson) and were changed to the new one.
- Tests: six combinations of lesson and child in `LessonRun.test.tsx`; `one-language.spec.ts` offline on phone, tablet and desktop; `all-lessons.spec.ts` now also checks the question of every activity and, as before, the layout on 8 screen sizes.
- App size 136.47 KB.
- **Not changed:** answers carry no `lang` attribute, as before, because some hold hidden texts in the child's language.
