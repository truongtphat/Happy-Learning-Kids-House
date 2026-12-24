---
category: delivery
title: "M14-12 Security and privacy review"
status: done
updated: 2026-12-25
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

Done 2026-12-25. No open finding above low.
1. **Drawings:** the stack test records every message of a drawing session: numbers only, none larger than 2,000 bytes. The new code logs nothing. Deleting the child or the account and signing out delete them on the device, after a warning that names how many.
2. **Roles:** all new addresses are in `EndpointMatrixTests`; another family gets 404.
3. **Upload:** PNG and WebP are recognised by their bytes. Pictures are shown by `<img>` or drawn on a canvas, never as HTML or SVG.
4. **Preview message:** only from the Studio's address, one picture. **Found and fixed:** it had no size limit; now at most 100 KB, with a test.
5. **Headers** are unchanged. Browsers may now send `PATCH`, from the allowed addresses only, with a test for every method.
6. **Privacy notice:** rows for time and results per lesson, time and number of drawings, and drawings that stay on the device, in both languages. The data model and the child-safety policy say the same.
7. **Lawyer brief:** question 13 asks whether the consent text covers time per lesson and time spent drawing.
8. The scanners are clean (4 of 4). `check_attack_tests.py` lists 45 of 47 planned attacks still without a test; they belong to the cards of M16, AI access.

**Low, left open:** the final consent text waits for the lawyer.
