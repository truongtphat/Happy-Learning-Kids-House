---
category: delivery
title: "M5-05 Review Vietnamese and child-facing English (you or a native reviewer)"
status: done
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-05
milestone: M5
feature: M5-FD
type: user
wave: 5
depends_on: [M5-TB]
model: user
owns: [content/seed/]
---

# M5-05 Review Vietnamese and child-facing English (you or a native reviewer)

## Goal
A human checks every child-facing text before launch, as the [content workflow](../../../03-content/content-workflow.md) requires. All Vietnamese so far is machine text.

## Steps
1. The orchestrator exports a review sheet (`pnpm --filter @dreamylearn/content validate` first, then lists prompts, hints, feedback and labels with lesson and activity ids; collect the unsure strings from the M5-10…M5-13 reports).
2. Read each lesson as a 6–8 year old would hear it: natural Vietnamese for a child, correct diacritics, terms as taught in Vietnamese primary schools ("phép cộng", "bớt", "lớn hơn", "bé hơn"), kind tone.
3. Check the English for a Pre A1 reader, and the six unverified `GDPT-M1-*` codes ([codes](../../../03-content/curriculum-codes.md)) against Circular 32/2018.
4. Send corrections as a list `lessonId / activityId / old → new`; the orchestrator applies them and reruns the gate.

## Done when
No open corrections, and the unverified codes are marked verified or removed.

## Report
- 2026-12-18: the user reviewed the full EN/VI sheet (431 strings) and approved it with no corrections. The six `GDPT-M1-*` codes stay `unverified` by the user's earlier decision (they check them later; content is easy to update or remove).
