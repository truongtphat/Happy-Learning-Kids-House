---
category: delivery
title: "M7-15 The daily time limit follows the child to every device"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-15
milestone: M7
feature: M7-FD
type: build
wave: 9
depends_on: [M7-14]
model: main
owns: [api/src/DreamyLearn.Api/Features/Children/, apps/kids/src/features/parent/, apps/kids/src/features/access/]
---

# M7-15 The daily time limit follows the child to every device

## Goal
A limit set on the parent's phone also applies on the child's tablet.

## What is built
- `child_profile.daily_limit_minutes` (0 = no limit), migration `AddDailyLimit`. `PUT /children/{id}/time-limit` accepts 0, 15, 30, 45 or 60; the children list and the account download include it.
- The sync answer (`access.dailyLimitMinutes`) carries it to every device; it is stored there, so it works offline.
- Settings saves to the server first and shows an error when that fails.

## Not included
Adding up play time over devices. The dashboard also shows the longest device per day, not the sum.

## Tests
| Check | Result |
|---|---|
| API | 365 passed |
| Kids unit tests | 332 passed |
| e2e | 141 passed, 110 skipped; the first-visit timing test failed next to other tests and was measured again alone |
| Full stack: limit set by the parent, applied and lifted on the child's own device | passed on desktop and phone |
