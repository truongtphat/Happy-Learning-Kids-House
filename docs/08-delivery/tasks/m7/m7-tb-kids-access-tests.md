---
category: delivery
title: "M7-TB Gate: child access in the kids app"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-TB
milestone: M7
feature: M7-FD
type: test
wave: 8
depends_on: [M7-10, M7-11, M7-12, M7-13]
model: main
owns: []
---

# M7-TB Gate: child access in the kids app

## Commands
kids tests, typecheck, lint, format, i18n check, size, e2e

## Results
| Check | Result |
|---|---|
| Kids unit tests | 330 passed |
| Typecheck, lint, format, i18n (264 keys) | clean |
| Size | 130.02 kB of 150 kB |
| e2e, incl. axe on the 4 new screens (EN/VI, 3 sizes) | 142 passed, 110 skipped (desktop-only) |
| Full stack (`e2e-stack/child-access.spec.ts`): open, link a second device, play, end, renew with the PIN, disconnect | passed on desktop and phone |

**Notes:** the first visit on simulated 3G takes 2.7 to 3.0 s alone against a 3 s limit, so that test can fail on a busy computer. Linking was tested with two browser windows, not by scanning the QR code with a real camera.
