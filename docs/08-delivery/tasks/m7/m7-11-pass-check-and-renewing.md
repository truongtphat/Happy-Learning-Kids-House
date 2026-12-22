---
category: delivery
title: "M7-11 Kids: pass check, waiting screen, renewing"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-11
milestone: M7
feature: M7-FD
type: build
wave: 6
depends_on: [M7-TA]
model: main
owns: [apps/kids/src/features/access/, apps/kids/src/features/parent/access/, apps/kids/src/features/sync/]
---

# M7-11 Kids: pass check, waiting screen, renewing

## Goal
Play stops kindly when the pass has ended, and only an adult can open it again. Rules: [spec](../../../01-product/child-access-spec.md).

## What was built
- `useAccessGuard` checks when the map, an island, the rewards or a lesson opens. A started lesson can always be finished.
- `/waiting` looks for a renewal every minute while it is visible and online.
- The Children tab shows the end date, a notice from 3 days before, and the form to open, change or end access.
- The app remembers the latest time it has seen, so turning the clock back does not extend a pass.
- Sync also works after a restart without opening the parent area first (it restored no session before).

## Tests
- `access-state.test.ts`, `access-store.test.ts`, `adult-access.test.tsx`, `run-sync.test.ts`
- e2e: `access.spec.ts`
