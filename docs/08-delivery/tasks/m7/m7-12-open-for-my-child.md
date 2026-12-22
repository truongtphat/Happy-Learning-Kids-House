---
category: delivery
title: "M7-12 Kids: open another device for a child"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-12
milestone: M7
feature: M7-FD
type: build
wave: 7
depends_on: [M7-11]
model: main
owns: [apps/kids/src/features/access/, apps/kids/src/features/parent/access/]
---

# M7-12 Kids: open another device for a child

## Goal
An adult opens the app on the child's own device with a QR code or a typed code. Rules: [spec](../../../01-product/child-access-spec.md).

## What was built
- `DevicesPanel` shows the QR code (drawn with `uqr`, loaded only there), the typed code and the linked devices with a disconnect button.
- `/open#CODE` or a typed code links the device after one tap. The code leaves the address bar at once.
- Linking for another child removes the first child's data from the device.
- Logging out on a linked device keeps its child; deleting the account removes everything.

## Tests
- `access-screens.test.tsx`, `adult-access.test.tsx`, `sign-out.test.ts`
