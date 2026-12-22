---
category: delivery
title: "M8-09 Milestone review, then plan M9"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-09
milestone: M8
feature: M8-REV
type: review
wave: 7
depends_on: [M8-08]
model: main
owns: []
---

# M8-09 Milestone review, then plan M9

## Goal
Close M8 and prepare the next step.

## Steps
1. The user plays two lessons on a real phone or tablet and approves the new Vietnamese texts.
2. README pass with a fresh recording of the lesson; skills and project-rules check; cleanup.
3. Update the redesign plan and `status.md`; pull request to `main`.
4. Write the full M9 cards and get the user's approval before building.

## Report
The user approved the new Vietnamese texts and the M9 plan on 2026-12-22. The user played two lessons on a real device without problems; PR #34 is merged to `main`. CodeQL found six problems in the design prototype (not in the app); fixed before the merge.

Done so far, 2026-12-22:
- README: new recording and picture of a lesson. The older recordings still show the previous screens; they are replaced in M9-08, because M9 changes the map and the parent area again.
- Found while recording and fixed: in a set of words, those of up to 3 letters were drawn much larger than the others ("cat", "dog", small "fish"; the answer "mắt" next to "miệng"). The size is now decided for the whole set (`large-labels.ts`). Kids 364 tests, ui 38, all lessons 52, journeys, access and axe 87, timing 3: all pass. Kids JS 131.7 kB. Stack tests were not repeated (Docker was off; the change is text size only).
- Skills: `cleanup.py` would have deleted files in the user's Gemini browser profile (`.local/`) and a worktree that is not an agent's. It now skips both. Left for the user to remove by hand if no longer needed: the worktree `dreamylearn-gemini-art` (its `.local/` holds raw pictures).
- M9 cards written.
