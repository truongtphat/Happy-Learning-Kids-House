---
category: delivery
title: "M20-00 Approve the M20 plan"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-00
milestone: M20
feature: M20-FA
type: user
wave: 1
depends_on: [M18-09]
model: user
owns: []
---

# M20-00 Approve the M20 plan

## Goal
Nothing is built until you approve the [M20 plan](../../m20-plan.md). Every other card depends on this one.

## Steps (you)
1. Read the plan and try the prototype: Studio → New lesson.
2. Check the [new texts](../../m20-plan.md#new-texts) and the four [new questions](m20-05-mixed-questions.md#new-questions), above all the Vietnamese.
3. Approve, or say what to change.

## After approval (orchestrator)
1. Set this card to `done` and the plan to `decided`; log it in the decision log.
2. Check the cards against the code M18 left behind. Create `milestone/m20` from `main`.

## Report

Approved by the user on 2026-12-24, after removing the help button. The branch starts before the library updates of PR #55, which still has conflicts with `main`; M20 does not touch those files.
