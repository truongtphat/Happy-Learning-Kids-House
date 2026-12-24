---
category: delivery
title: "M21-09 Security review"
status: done
updated: 2026-12-25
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
Done 2026-12-25. No open finding ([security log](../../../05-policies/security.md)).
1. Own words: `own-words.spec.ts` searches storage, requests, console and address. A typed answer with right or wrong was looked at the same way in a browser: the stored and sent event has only `correct` and `attempt`.
2. A lesson with `<img onerror>` and `<b>` as answers shows them as text; no script runs. No place in either app inserts HTML.
3. Lessons with 50,000 `{`, a text of 80,000 characters and answers of only signs open in the usual time. What a child types is limited to 40 letters, own words to 120.
4. The list of formats is built into the API; no address or setting changes it.
5. No new field, event or table; the privacy notice stays right.
6. Scanners 4 of 4 clean, no new dependency.
