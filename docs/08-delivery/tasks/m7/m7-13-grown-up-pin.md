---
category: delivery
title: "M7-13 Kids: grown-up PIN"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-13
milestone: M7
feature: M7-FD
type: build
wave: 7
depends_on: [M7-11]
model: main
owns: [apps/kids/src/features/access/, apps/kids/src/features/parent/settings/]
---

# M7-13 Kids: grown-up PIN

## Goal
An adult renews on the child's device without internet, for at most 7 days. Rules: [spec](../../../01-product/child-access-spec.md).

## What was built
- Settings: choose or change the 6 digits, with the account password.
- `/renew` checks the PIN on the device. After 5 wrong tries it waits 5 minutes, also after a reload.
- The renewal is sent at the next sync and shown to the adult in the Children tab.

## Tests
- `grown-up-pin.test.ts`, `access-screens.test.tsx`, `adult-access.test.tsx`
- e2e: `access.spec.ts` renews offline
