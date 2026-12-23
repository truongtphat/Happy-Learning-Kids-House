---
category: delivery
title: "M10-08 Security review"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-08
milestone: M10
feature: M10-REV
type: review
wave: 6
depends_on: [M10-TA]
model: main
owns: []
---

# M10-08 Security review

## Goal
Run the `security-review` skill on the M10 changes. Look closely at:
- **embedding:** only `/preview`, only by the Studio's address; messages checked by address and window on both sides;
- **`GET /staff/media/{id}/content`:** staff only, by id, fixed content types, nothing outside the storage folder;
- the Studio's new security headers, and blob addresses that are released;
- review rules: hiding a button is only comfort, the server still refuses reviewing one's own lesson.

## Report

Done 2026-12-23. No critical, high or medium findings.
- **Scanners:** 4/4 clean. One new package, `@axe-core/playwright` (tests only, already used by the kids app).
- **Embedding:** tested in the browser with two real sites: the Studio can embed `/preview` and nothing else, another site can embed nothing, also with the service worker installed. Both sides check address and window of each message; the lesson is validated again; pictures are only accepted as files. The frame is sandboxed and gets no permissions. The preview saves no progress and no language.
- **`GET /staff/media/{id}/content`:** staff only, looked up by id, content type from a fixed list, `nosniff` on every answer. The path comes from the database, never from the caller, and `ResolvePath` keeps it inside the storage folder.
- **Studio headers:** same strict policy as the kids app plus exactly the API and kids addresses. This closes the medium finding from M4. Sound may come from any https address, because voice samples do. Blob addresses are released (tested).
- **Review rules:** the server still refuses reviewing one's own lesson (`reviewer_is_author`, API tests); the Studio only hides the button.
- **Kids headers:** `connect-src` now names the API; no other address was added.
- **Low, accepted:** missing Vietnamese is blocked in the Studio but not by the API.
