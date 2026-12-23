---
category: delivery
title: "M11-04 Security review"
status: done
updated: 2026-12-23
related:
  - 03-content/grade-1-outline.md
  - 08-delivery/roadmap-tasks.md
id: M11-04
milestone: M11
feature: M11-REV
type: review
wave: 5
depends_on: [M11-TA]
model: main
owns: []
---

# M11-04 Security review

## Goal
Run the `security-review` skill on the M11 changes: the new catalog field in the API, lesson text without links or markup, new packages.

## Report

Done 2026-12-23. No findings.
- **Scanners:** 4/4 clean. No new package.
- **API:** one nullable column of two characters, written only by the catalog import and read by the public catalog. No new endpoint.
- **Lessons:** no link or markup in any of the 83 lessons.
- **Kids app:** the path in the address (`?path=vi`) is only compared with the known paths, never shown or used as an address. No new child data and no new network call.
