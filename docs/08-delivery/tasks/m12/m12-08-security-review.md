---
category: delivery
title: "M12-08 Security and privacy review"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
  - 05-policies/security.md
id: M12-08
milestone: M12
feature: M12-REV
type: review
wave: 9
depends_on: [M12-TB]
model: main
owns: [docs/05-policies/]
---

# M12-08 Security and privacy review

## Goal
Close M12 without an open finding above low.

## Check, besides the standard review
1. Every `/paths` call and `PUT /children/{id}/path` with another parent, a staff token, a linked device and no sign-in.
2. The path name everywhere it is shown: text only.
3. The random device number: per child, not in logs, not in usage totals, in the download, gone after deletion.
4. Time and paths are used only for supervision and the child's development ([rule](../../../05-policies/child-safety-and-privacy.md#adult-supervision-and-online-time)).
5. Public privacy notice, EN and VI: add paths and time per device. The lawyer's brief needs the same two points: tell the user, who sends it.
6. A new row in the security log.

## Report

Done 2026-12-23. **Pass**, no open finding. 4/4 scanners clean, no new dependency.

1. Another parent gets 404, staff 403, and a linked device without a sign-in 401 on all five calls (`PathTests`). Every query is limited to the signed-in parent.
2. The path name is only shown as text by React; there is no HTML sink in the change. The API refuses links in it.
3. The device number is made per child and device, is in no log and no usage total, is in the download, and goes with the child or the account.
4. Time and paths are shown only to the adult and the child. No goals, rankings or comparisons.
5. The notice names paths and time per device, EN and VI (`TODO(review-vi)`, like the rest of it). The user adds the same two points to the lawyer's brief.
