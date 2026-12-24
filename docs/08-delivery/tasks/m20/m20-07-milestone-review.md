---
category: delivery
title: "M20-07 Milestone review"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-07
milestone: M20
feature: M20-REV
type: review
wave: 7
depends_on: [M20-06]
model: main
owns: []
---

# M20-07 Milestone review

## Goal
Close M20.

## Steps
1. **Full end-to-end run and demos** ([rule](../../execution-model.md#end-to-end-run-and-demos-for-the-user)): a Vietnamese child in an English lesson; an English child in a Tiếng Việt lesson; a new lesson from the form to the map. Then stop for the user's review.
2. README: Highlights and a recording of a language lesson.
3. Skills and project-rules check: `author-lesson`, `api-feature`, `new-activity-template`.
4. [Technical documents](../../execution-model.md#technical-documents-at-every-milestone-end): playing a lesson, publishing, data model, database findings.
5. Pilot plan: one more thing to watch, "Does the child understand the questions of language lessons?"
6. Check the [M21 plan](../../m21-plan.md) and [M16-02](../m16/m16-02-lessons-api.md) against what M20 changed.
7. Cleanup. The languages prototype stays until M19 is decided.
8. Update `status.md`; after the approval, pull request to `main`.

## Report

Steps 1 to 6 done on 2026-12-24. Demos in `demo-results/m20/` (not in git): author, reviewer and child of a new lesson, a Vietnamese child in an English lesson, an English child in a Tiếng Việt lesson, each on computer and phone. M21 and M16-02 still fit. Approved by the user and merged in PR #56 on 2026-12-24. The demo videos stay until the user no longer needs them.
