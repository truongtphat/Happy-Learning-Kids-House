---
category: delivery
title: "M7-07 API: access passes"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-07
milestone: M7
feature: M7-FC
type: build
wave: 2
depends_on: [M7-06]
model: main
owns: [api/src/DreamyLearn.Api/Features/Access/, api/src/DreamyLearn.Api/Data/]
---

# M7-07 API: access passes

## Goal
A parent can open, renew and end the time during which a child may play. Rules: [spec](../../../01-product/child-access-spec.md).

## What was built
- Table `access_pass`. The current pass is the one with the latest end that nobody ended; opening a new one ends the earlier ones, so a renewal on a device can extend an adult's pass but never shorten it.
- `GET`, `PUT`, `DELETE /children/{id}/pass`. `PUT` needs the account password and is rate limited; the end is at most 366 days ahead. `DELETE` needs no password: ending is always safe.
- Passes, devices and whether a PIN is set are in the account download, and are deleted with the child.

## Tests
- Unit: `Access/AccessPassRulesTests.cs`
- Database: `Integration/AccessTests.cs`
