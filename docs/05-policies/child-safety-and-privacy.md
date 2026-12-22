---
category: policies
title: "Child safety & privacy"
status: decided
updated: 2026-12-22
related:
  - 04-architecture/data-model.md
---

# Child safety & privacy

## Data minimization
- About a child we collect only: nickname, avatar, birth year, language, voice preference and progress.
- **No child email, photo or real name is required.**
- A parent gives explicit consent at sign-up and can export or delete all of the family's data.
- An adult opens the app for each child and chooses for how long ([child access](../01-product/child-access-spec.md)).

## Legal
- Comply with Vietnam's **Personal Data Protection Law 91/2025/QH15** and **Decree 356/2025/NĐ-CP**, in force since 2026-01-01 (they replaced Decree 13/2023). Penalties: Decree 330/2026/NĐ-CP. Children's data needs the parent's consent; from age 7 the child's own consent may be needed too ([checklist](privacy-notice.md#legal-checklist)).
- If marketing outside Vietnam, follow **COPPA** (US) and **GDPR-K** (EU) principles.
- Not legal advice. Review with a professional before the public launch.

## In the kids app
- No ads, no third-party analytics or tracking SDKs. Only first-party, anonymous, aggregate metrics.
- No external links and no free-text content visible to other users.
- The parent area (settings, data, account) sits behind a **parent gate** (a simple adult math question or the parent password).

## Security
Technical protection of this data: see [security](security.md).

## Kind UX (from the session summary)
- No shaming language, harsh error states or punishing timers.
- No aggressive streak reminders or competitive leaderboards.
- Accessibility: readable contrast, scalable text, keyboard support, tap targets ≥ 48 px, reduced motion respected.
