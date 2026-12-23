---
category: delivery
title: "M13-09 Security review"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-09
milestone: M13
feature: M13-REV
type: review
wave: 8
depends_on: [M13-08]
model: main
owns: [docs/05-policies/]
---

# M13-09 Security review

## Goal
Close M13 without an open finding above low.

## Check, besides the standard review
1. A scene can only name flat `.webp` files; no address, folder or script gets through the schema, the build or the loader.
2. The canvas, SVG and styles work under the current security headers; no rule is loosened.
3. No new data about the child: scenes and poses are not recorded.
4. Art: original, no brand or known character, prompts logged.
5. A new row in the security log.

## Report
