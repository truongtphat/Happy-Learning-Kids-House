---
category: delivery
title: "M7-06 Close the gaps between the privacy notice and the app"
status: review
updated: 2026-12-22
related:
  - 05-policies/privacy-notice.md
  - 08-delivery/roadmap-tasks.md
id: M7-06
milestone: M7
feature: M7-FB
type: build
wave: 1
depends_on: []
model: main
owns: [api/src/DreamyLearn.Api/Features/Account/, api/src/DreamyLearn.Api/Features/Auth/, apps/kids/src/features/parent/, apps/kids/src/features/progress/clear-account-data.ts, apps/kids/src/features/sync/run-sync.ts, docs/05-policies/]
---

# M7-06 Close the gaps between the privacy notice and the app

## Goal
The app does what the notice says, for everything that does not depend on the lawyer.

## Scope
| Gap | Fix |
|---|---|
| Docs cite Decree 13/2023, replaced on 2026-01-01 | Cite Law 91/2025/QH15 and Decree 356/2025; rewrite the checklist |
| No notice link at sign-up | `PrivacyLink` next to the consent box, shown when `VITE_PRIVACY_URL` is set |
| Only the time of consent is stored | `parent_account.consent_version`; the API accepts only known versions; a test fails when the text changes without a new version |
| The download is not complete | Adds every learning event, voice choices, consent version and sign-in sessions (never hashes) |
| Data stays on devices | Cleared after log-out, after deleting a child, and when a child was deleted on another device. Log-out first tries to save, and warns before losing unsaved progress |
| The notice lists a voice choice parents do not have | Removed from the notice until it exists |

## Out of scope
- The new consent wording (waits for the lawyer), password reset (needs an email provider).
- An account deleted on another device leaves a copy on this one until log-out: solved by device links ([spec](../../../01-product/child-access-spec.md#offline-rules)).
- Expired sign-in rows are kept until the account is deleted.
- Logging out while offline cannot end the session on the server, so the next visit online may still be signed in.

## Tests
API: consent version accepted, unknown and missing; download contains events, sessions and version, never secrets. Kids: link shown and hidden, version sent, text matches its version, data cleared per child and per account, unsaved progress kept, another parent's child kept.

## Report
- **Summary:** built and tested on branch `fix/privacy-notice-gaps`; not merged yet.
- **Checks (2026-12-22):** API 234 unit and 96 database tests, kids 278 tests, kids e2e 109 passed and 110 skipped, typecheck, lint, format, i18n, security scan: all pass. Kids initial JS 127.83 kB of 150 kB.
- **Before deploy:** set `VITE_PRIVACY_URL` in the kids build (M3-11), or the notice link stays hidden. New Vietnamese strings are machine text and are in the review workbook.
