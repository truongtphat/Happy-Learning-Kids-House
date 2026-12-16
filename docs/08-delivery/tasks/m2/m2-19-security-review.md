---
category: delivery
title: "M2-19 Security review"
status: todo
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-19
milestone: M2
feature: M2-REVIEW
type: review
wave: 10
depends_on: [M2-21]
model: main
owns: [docs/08-delivery/]
---

# M2-19 Security review

## Goal
M2 stays secure by default before it closes ([security policy](../../../05-policies/security.md)).

## Steps
1. Follow the `security-review` skill (`security_scan.py` must print `OK`).
2. Review the M2 code for: no `dangerouslySetInnerHTML` or HTML from packs (lesson text renders as text only); pack file paths can't escape their folder (manifest path rule, `encodeURIComponent` in URLs); every fetched JSON is validated before use; IndexedDB holds only the data-model fields (no child PII); no third-party requests (`git grep -nE "https?://" apps/kids/src` → only comments/tests, if any); the service worker caches only same-origin files.
3. `pnpm audit --audit-level high` clean, including the new `dexie`, `fake-indexeddb` and `@playwright/test`.

## Acceptance criteria
- [ ] `security_scan.py` prints `OK`
- [ ] No critical/high findings open

## Report (filled in by the orchestrator)
- **Summary:**
- **Follow-ups:**
