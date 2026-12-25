---
category: policies
title: "Child safety & privacy"
status: decided
updated: 2026-12-23
related:
  - 04-architecture/data-model.md
---

# Child safety & privacy

## Data minimization
- About a child we collect only: nickname, avatar, birth year, language, voice preference and progress.
- **No child email, photo or real name is required.**
- A parent gives explicit consent at sign-up and can export or delete all of the family's data.
- An adult opens the app for each child and chooses for how long ([child access](../01-product/child-access-spec.md)).

## Adult supervision and online time
**Every child learns under the supervision of a responsible adult, who can see how long the child spends in the app.** This also holds for custom paths, family lessons, AI help and classes.

- **One purpose.** Data about a child, including time, is collected only so that adults can supervise and help the child develop well. That includes saving the child's own progress and showing what they practised. It is never used for ads, selling, profiling, ranking children or training AI.
- **Only what supervision needs.** Time in DreamyLearn per day, of which in the Art corner, the number of drawings, learning progress, and per lesson the time and the answers that were right the first time. **Never a drawing itself:** drawings stay on the device. Never other apps or websites, location, camera, microphone, screen recordings or live watching.
- **Only the child's own adults see it.** Today that is the parent or guardian. A teacher needs the parent's approval first ([roles](../01-product/child-access-spec.md#after-the-pilot)).
- **Shown to help, not to blame.** Calm wording, no comparison with other children, no alarm. The child sees no counter or warning. The adult is asked before drawings are deleted from a device.
- **New data about a child needs a reason.** If it does not help an adult supervise or support the child, we do not collect it.

Anonymous usage totals are not data about a child, because they are not linked to any child, device or account ([list](privacy-notice.md#what-the-app-stores-source-of-truth-for-both-notices)). They stay separate and are never joined with a child's data.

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
