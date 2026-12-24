---
category: delivery
title: "M21-09 Security review"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-09
milestone: M21
feature: M21-REV
type: review
wave: 10
depends_on: [M21-TA]
model: main
owns: [docs/05-policies/]
---

# M21-09 Security review

## Goal
Close M21 without an open finding above low.

## Check, besides the standard review
1. **A child's typed text leaves the screen nowhere:** network traffic, IndexedDB, `localStorage`, metrics, console, address. Looked at by hand in a browser, not only by the test.
2. Typed text and texts of authors are shown as text only.
3. An odd lesson (very long answers, many blanks, `{` in the text) cannot freeze the app.
4. The generated list cannot be changed from outside.
5. The privacy notice stays right: no new data about a child.
6. A new row in the security log.

## Report
