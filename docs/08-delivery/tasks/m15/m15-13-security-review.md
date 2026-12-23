---
category: delivery
title: "M15-13 Security review"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-13
milestone: M15
feature: M15-REV
type: review
wave: 10
depends_on: [M15-12]
model: main
owns: [docs/05-policies/]
---

# M15-13 Security review

## Goal
Close M15 without an open finding above low.

## Check, besides the standard review
1. All scene addresses are for admins only; tried as author, reviewer, parent, linked device and signed out.
2. A scene's text, file names and numbers can never become HTML, a style or an address, in the Studio, the preview and the kids app.
3. Preview messages: sender checked in both directions; number and size of pictures limited.
4. Uploads: real WebP only, size limits also on the server.
5. Publishing twice at once, or failing halfway, leaves a working catalog.
6. Security headers unchanged; only `/preview` can be embedded, only by the Studio.
7. No data about children. New row in the security log.

## Report
