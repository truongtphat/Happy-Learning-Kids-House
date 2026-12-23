---
category: delivery
title: "M10-08 Security review"
status: todo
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
