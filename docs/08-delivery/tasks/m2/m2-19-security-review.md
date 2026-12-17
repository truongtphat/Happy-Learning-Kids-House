---
category: delivery
title: "M2-19 Security review"
status: done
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
- [x] `security_scan.py` prints `OK`
- [x] No critical/high findings open

## Report (filled in by the orchestrator)
- **Summary:** `security_scan.py`: `OK: 4/4 scanners clean`. Code review: no `dangerouslySetInnerHTML`/`innerHTML`/`eval` and no `http(s)://` literals in `apps/kids/src`; `packFileUrl` uses `encodeURIComponent` and manifest file paths must match a flat-name regex; catalog, manifest and lesson JSON all go through the schema validators; progress events carry only data-model fields (empty/answer payloads, local child id); the service worker only runtime-caches `/art/` and denies navigation fallback for `/art/` and `/packs/`. The M0 low finding (no CSP) is fixed: `apps/kids/public/_headers` sets a strict CSP (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, inline styles only as attributes), nosniff, no-referrer and a Permissions-Policy. Verified by loading `/`, `/map`, an island and a lesson from the built app with that CSP applied: no violations; a deliberately broken policy was detected, so the check works.
- **Follow-ups:** (1) the headers are only read by Cloudflare Pages: re-check them on the deployed site; (2) API security headers and CORS stay with M3-13.
