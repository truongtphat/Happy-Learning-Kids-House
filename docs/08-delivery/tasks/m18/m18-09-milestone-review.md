---
category: delivery
title: "M18-09 Milestone review"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-09
milestone: M18
feature: M18-REV
type: review
wave: 9
depends_on: [M18-08]
model: main
owns: []
---

# M18-09 Milestone review

## Goal
Close M18.

## Steps
1. **Full end-to-end run and demos** ([rule](../../execution-model.md#end-to-end-run-and-demos-for-the-user)). Nothing new can be seen, so one short recording for each app is enough: switch to Vietnamese, open a lesson; in the Studio edit a text in both languages. Then stop for the user's review.
2. README: refresh Highlights only if a sentence is no longer right.
3. Skills and project-rules check: `i18n-check`, `new-activity-template`, `api-feature`, and the i18n rule in `AGENTS.md`.
4. [Technical documents](../../execution-model.md#technical-documents-at-every-milestone-end): `packages/language` in the module map and patterns.
5. Check the [M14 plan](../../m14-plan.md) against what M18 changed.
6. Cleanup.
7. Update `status.md`; after the approval, pull request to `main`.

## Report

Done 2026-12-24.
- Steps 1 to 5 done. End-to-end results are in [M18-TA](m18-ta-tests.md), run on the final app code. Demos: kids and Studio, computer and phone, in `demo-results/m18/`.
- README: every sentence is still right, nothing changed. Skills: `i18n-check` updated in M18-06; the others name nothing that moved. M14 plan: not affected.
- Technical documents: module map, tech stack, patterns, lesson journey.
- The user approved the merge; PR #54 merged with all GitHub checks green. CodeQL found one unescaped value in the question formats mock-up (not in an app); fixed before the merge.
- Cleanup: test output, the comparison copy of `main` and the test database removed.
