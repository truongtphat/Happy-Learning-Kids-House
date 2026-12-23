---
category: delivery
title: "M15-12 Templates with the final art"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-12
milestone: M15
feature: M15-ART
type: build
wave: 9
depends_on: [M15-01, M15-TB]
model: main
owns: [content/scenes/, docs/02-brand/mascot-nunu.md, docs/02-brand/assets/]
---

# M15-12 Templates with the final art

## Goal
Four new templates, made in the new editor itself: the best test of it.

## Steps
1. Prepare the approved art; prompts into the log.
2. Build each theme in the Studio with the [new choices](../../m15-plan.md#new-choices). Write down everything that was slow or unclear.
3. Export each to `content/scenes/<slug>/`, so a new database starts with all six.
4. Small problems are fixed at once; larger ones go into the milestone review.
5. **You approve** each theme on computer, tablet and phone, thinking and celebrating.

Themes without art stay out and can be added any time later, by you in the Studio.

## Static checks
`pnpm --filter @dreamylearn/content validate`; commands 1 and 3 of M15-TB again.

## Report
