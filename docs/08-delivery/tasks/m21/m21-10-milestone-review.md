---
category: delivery
title: "M21-10 Milestone review"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-10
milestone: M21
feature: M21-REV
type: review
wave: 11
depends_on: [M21-09]
model: main
owns: []
---

# M21-10 Milestone review

## Goal
Close M21.

## Steps
1. **Full end-to-end run and demos** ([rule](../../execution-model.md#end-to-end-run-and-demos-for-the-user)): each new format on phone and computer, in English and Vietnamese; an author makes a question of each. Then stop for the user's review.
2. **The user tries the keyboard answers on a real phone and iPad**, because a browser test cannot show the real keyboard.
3. README: Highlights and a recording of the new formats.
4. [Technical documents](../../execution-model.md#technical-documents-at-every-milestone-end): lesson journey, lesson format, patterns, module map.
5. Skills and rules: `new-activity-template`, `author-lesson`; "five templates" becomes nine in `AGENTS.md`.
6. Pilot plan: which formats do children understand alone, and does a right answer ever count as wrong?
7. Check the [M14 plan](../../m14-plan.md) and [M16-02](../m16/m16-02-lessons-api.md).
8. Cleanup. Update `status.md`; after the approval, pull request to `main`.

## Report

Done 2026-12-25.
1. Every suite passed in the [gate](m21-ta-tests.md); the code of the apps has not changed since. Demos in `demo-results/m21/` (not in git): the new formats in English and Vietnamese, and author, reviewer, child and parent of a new lesson, each on computer and phone.
2. **Merged without the user's look at it, as the user said on 2026-12-24** ([decision log](../../../06-decisions/decision-log.md)). **Still open for the user:** typing an answer on a real phone and iPad (`run-local`, step 4); the new texts in the reports of M21-06, M21-07 and M21-08; the fish instead of the cow.
3. README: nine formats and two pictures.
4. Lesson journey, lesson format and patterns say what is built.
5. `AGENTS.md` and both skills name nine formats.
6. Pilot plan: two things to watch.
7. M14 still fits: its record counts `answered` events, which own words do not send. M16-02 already names nine formats.
