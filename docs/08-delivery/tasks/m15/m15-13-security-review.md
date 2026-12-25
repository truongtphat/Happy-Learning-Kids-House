---
category: delivery
title: "M15-13 Security review"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-13
milestone: M15
feature: M15-REV
type: review
wave: 10
depends_on: [M15-TB]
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
Done 2026-12-25: **pass.** Scanners 4/4 clean, 683 API tests pass.

| # | Result |
|---|---|
| 1 | All eight scene addresses and the two choices of a scene are in `EndpointMatrixTests` as admin only |
| 2 | Strict reading in `SceneContentRules`; names are shown as text; places go through numbers with limits |
| 3 | Sender and address checked on both sides; 60 pictures, 1 MB each |
| 4 | The server checks the kind and size of an upload, and 200 KB for the whole scene when publishing |
| 5 | `TwoPublishingAtOnceMakeNoDoubleVersion`, `AfterAFailureChildrenKeepTheOldVersionAndTryingAgainWorks` |
| 6 | Looked at in the built apps: `frame-ancestors` is the Studio for `/preview`, `none` elsewhere |
| 7 | No data about children |

**Low, open:** "Use this version again" does not send when the draft was last seen, so a change saved in another window in between is replaced. The other window still has its work and is asked. Only admins, and nothing reaches children without publishing.
