---
category: delivery
title: "M7-09 API: sync from a linked device, offline renewals, grown-up PIN"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-09
milestone: M7
feature: M7-FC
type: build
wave: 4
depends_on: [M7-08]
model: main
owns: [api/src/DreamyLearn.Api/Features/Access/, api/src/DreamyLearn.Api/Features/Sync/]
---

# M7-09 API: sync from a linked device, offline renewals, grown-up PIN

## Goal
A linked device saves its child's progress, learns the end date and reports renewals made without internet. Rules: [spec](../../../01-product/child-access-spec.md).

## What was built
- `POST /device/sync` has the same body and answer as `/sync`, for its own child only. `device_unlinked` tells the device to remove the child's data; `device_unknown` (no cookie) does not.
- Sync takes `renewals` and answers `access` (end, server time, PIN hash). A renewal is refused when an adult opened or ended access after it was made.
- `GET`/`PUT /account/grown-up-pin`: 6 digits, stored as PBKDF2-SHA256 with 600,000 rounds so the device can check it offline.

## Tests
- Unit: `Access/`
- Database: `Integration/AccessTests.cs`
