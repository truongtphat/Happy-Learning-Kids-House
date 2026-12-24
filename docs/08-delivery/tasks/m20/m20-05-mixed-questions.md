---
category: delivery
title: "M20-05 Content: the four mixed questions"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-05
milestone: M20
feature: M20-FC
type: build
wave: 3
depends_on: [M20-04]
model: main
owns: [content/, .claude/skills/author-lesson/]
---

# M20-05 Content: the four mixed questions

## Goal
No lesson needs two languages to be solved.

Checked on 2026-12-24: of 238 questions in language lessons, four ask for a translation ("What is this in Vietnamese: yellow?"). All others work in one language as they are.

## New questions
Vietnamese is `TODO(review-vi)`; the lesson format needs it, children do not see it.

| Lesson, activity | English | Tiếng Việt | Answers (right one first) |
|---|---|---|---|
| `lang-words-02` a4 | What colour is grass? | Cỏ có màu gì? | green, red |
| `lang-words-03` a4 | Who is mum's mum? | Ai là mẹ của mẹ? | grandma, baby |
| `lang-words-04` a4 | Which one do we drink? | Mình uống thứ nào? | milk, bread |
| `lang-words-05` a4 | What do you use to eat? | Con dùng gì để ăn? | mouth, ear |

All pictures exist in these lessons already.

## Steps
1. Change the four activities, with pictures, hint and mixed order of answers. The four lessons get version 2 in `catalog.json`.
2. `content` rule test: in a lesson that teaches English, no English question, hint or answer has Vietnamese letters or asks for a translation; in a Tiếng Việt lesson, no Vietnamese text asks for English.
3. `author-lesson` skill: write the question in the lesson's language first; the other language is still required but not shown to children.

## Checks
`pnpm --filter @dreamylearn/content validate`, `test`, `build-packs` · `pnpm --filter kids e2e all-lessons` for the four lessons.

## Report

Done 2026-12-24. The four questions are replaced as in the table, with pictures from the same lessons; version 2 in the catalog.
- New hints, because "Look at the picture" no longer fits: "Think of a garden.", "She has grey hair.", "It is in a glass.", "It has teeth." (Vietnamese `TODO(review-vi)`, not shown to children).
- New content rule for all 83 lessons: no English lesson shows Vietnamese letters or asks for Vietnamese, no Tiếng Việt lesson asks for English.
- 477 content tests pass, 83 lessons valid, the four lessons played in both languages in the browser.
