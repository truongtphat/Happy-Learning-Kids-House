---
category: delivery
title: "M7-08 API: device links and link codes"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-08
milestone: M7
feature: M7-FC
type: build
wave: 3
depends_on: [M7-07]
model: main
owns: [api/src/DreamyLearn.Api/Features/Access/]
---

# M7-08 API: device links and link codes

## Goal
An adult connects a child's device without anyone signing in on it. Rules: [spec](../../../01-product/child-access-spec.md).

## What was built
- `POST /children/{id}/link-codes`: 8 characters without look-alikes, works once, 10 minutes, stored as a hash, only the newest code of a child works.
- `POST /device/link` (anonymous, rate limited) swaps the code for the `dl_device` cookie: `HttpOnly`, `Secure`, `SameSite=Strict`, path `/device`, stored hashed. At most 10 devices per child.
- `GET /children/{id}/devices` and `DELETE /children/{id}/devices/{deviceId}`.

## Tests
- Unit: `Access/LinkCodesAndPinTests.cs`
- Database: `Integration/AccessTests.cs`
