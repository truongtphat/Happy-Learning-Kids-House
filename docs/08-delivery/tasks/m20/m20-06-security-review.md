---
category: delivery
title: "M20-06 Security review"
status: todo
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-06
milestone: M20
feature: M20-REV
type: review
wave: 6
depends_on: [M20-TA]
model: main
owns: [docs/05-policies/]
---

# M20-06 Security review

## Goal
Close M20 without an open finding above low.

## Check, besides the standard review
1. `POST /staff/lessons`: only admin and author; a lesson cannot be put in place of an existing one, so no child's progress moves to it.
2. The place check runs on saving, review and publishing; it cannot be avoided by sending to review directly.
3. Titles are shown as text only.
4. Session cleanup never removes the marks that uncover a copied session.
5. The change of question language adds no new data about a child.
6. A new row in the security log.

## Report
