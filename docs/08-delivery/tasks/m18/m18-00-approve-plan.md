---
category: delivery
title: "M18-00 Approve the M18 plan"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-00
milestone: M18
feature: M18-FA
type: user
wave: 1
depends_on: [M13-TA]
model: user
owns: []
---

# M18-00 Approve the M18 plan

## Goal
Nothing is built until you approve the [M18 plan](../../m18-plan.md). Every other card depends on this one.

## Steps (you)
1. Read the plan, above all [what changed since the first draft](../../m18-plan.md#changed-since-the-first-draft) and the only change in behavior, [M18-07](m18-07-unknown-language.md).
2. Approve, or say what to change.

## After approval (orchestrator)
1. Set this card to `done` and the plan to `decided`; log the approval in the decision log.
2. Create `milestone/m18` from `main` and commit the plan there.

## Report
