---
category: delivery
title: "M14-12 Security and privacy review"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m14-plan.md
  - 08-delivery/roadmap-tasks.md
id: M14-12
milestone: M14
feature: M14-REV
type: review
wave: 7
depends_on: [M14-TB]
model: main
owns: [docs/05-policies/]
---

# M14-12 Security and privacy review

## Goal
Close M14 without an open finding above low, with true privacy texts.

## Check, besides the standard review
1. Drawings: no request, log, error message or total contains one. Deleted with child, account and sign-out.
2. `lesson-record` and all `art-corner` addresses: right roles, no access to another family.
3. Upload: only real PNG and WebP; a picture is always shown as an image, never as SVG or HTML.
4. Studio preview message: only from the Studio's address; pictures limited in number and size.
5. Security headers unchanged.
6. Privacy notice, EN and VI: new rows for lesson time and results, Art corner time and number of drawings, and drawings kept only on the device. Same change in the data list, `child-safety-and-privacy.md` and the data model.
7. One point added to the lawyer brief: time per lesson and in the Art corner, and whether the consent text covers it.
8. A new row in the security log.

## Report
