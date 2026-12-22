---
category: delivery
title: "M7-10 Kids: demo lessons without an account"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-10
milestone: M7
feature: M7-FD
type: build
wave: 6
depends_on: [M7-TA]
model: main
owns: [apps/kids/src/features/access/, apps/kids/src/features/parent/ProfilePicker.tsx]
---

# M7-10 Kids: demo lessons without an account

## Goal
A visitor without an account can try two lessons, and nothing is saved. Rules: [spec](../../../01-product/child-access-spec.md).

## What was built
- `/try` shows the two demo lessons. Map, islands, rewards and every other lesson lead there.
- Demo lessons record no progress, stars, daily play time or usage totals.
- "Play without a profile" is gone.

## Tests
- `access/access-screens.test.tsx`, `LessonPlayerScreen.test.tsx`, `use-session-metrics.test.ts`
- e2e: `access.spec.ts`
