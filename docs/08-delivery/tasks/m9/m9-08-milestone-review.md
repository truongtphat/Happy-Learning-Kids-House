---
category: delivery
title: "M9-08 Milestone review, then plan M10"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-08
milestone: M9
feature: M9-REV
type: review
wave: 6
depends_on: [M9-07]
model: main
owns: []
---

# M9-08 Milestone review, then plan M10

## Goal
Close M9 and prepare the Studio.

## Steps
1. The user tries the map, an island, the stickers and the parent area on a real phone or tablet, and approves the new Vietnamese texts.
2. README pass: new recordings of the family journey (phone and desktop) and of parent and child on two devices; new map and dashboard pictures. Skills and project-rules check; cleanup.
3. Update the redesign plan and `status.md`; pull request to `main`.
4. Get the user's answer on the Studio preview ([choice 5](../../../02-brand/redesign-plan.md#4-rule-changes)), then write the M10 cards.

## Report
Done on 2026-12-23:
- **README:** new recordings of the family journey (phone and desktop) and of parent and child on two devices; new map and dashboard pictures. The minutes of the week in them are example data in the throwaway database.
- **Found while recording and fixed:** a day with only a few seconds of play showed "0" under a full bar. The bars now use the same rounded minutes as the numbers (`PlayDaysChart`, with a test).
- **Rules and skills:** the rules check is clean and no skill needed a change. README recordings have now been made by hand three times: a candidate for a skill (backlog in [skills](../../../07-engineering/skills.md)).
- **Cleanup:** test reports removed. The worktree `dreamylearn-gemini-art` is the user's and stays.

- **User approval:** the user approved M9 with its new Vietnamese texts on 2026-12-23, after getting a local HTTPS address to try it on a phone. Offline play could not be tried that way (temporary certificate); it stays in the real-device pass after the deploy.
- **Choice 5** was approved too. Writing the M10 cards (step 4) is the first step of M10.
