---
category: delivery
title: "M7-16 Fair sign-in limit; the day starts at local midnight"
status: done
updated: 2026-12-22
related:
  - 05-policies/security.md
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-16
milestone: M7
feature: M7-FD
type: build
wave: 9
depends_on: [M7-15]
model: main
owns: [api/src/DreamyLearn.Api/Features/, apps/kids/src/shared/date/, apps/kids/src/features/]
---

# M7-16 Fair sign-in limit; the day starts at local midnight

## Goal
Families behind one internet address do not block each other, and a child's day starts at midnight where they live.

## What was built
- `/auth/refresh` and `/auth/logout` have only the general limit (300 a minute per address). Login, sign-up and link codes keep 10 a minute per address.
- Opening access, setting the grown-up PIN and deleting the account count wrong passwords per account (`PasswordPolicy`).
- `toLocalDate` is the one way the kids app gets "today"; usage totals stay in UTC because they are server totals.
- The dashboard sends the parent's date (`?today=`). The server uses it only when some time zone can have that date now.

## Tests
| Check | Result |
|---|---|
| API | 373 passed, with new tests for both limits and for play after local midnight |
| Kids unit tests | 335 passed, with day changes in Vietnam and New York time |
| e2e | 142 passed, 110 skipped (desktop-only) |
| Full stack | 4 journeys in a row passed in 44 s; before the fix the same run was blocked |
