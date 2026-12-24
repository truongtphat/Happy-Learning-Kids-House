---
category: product
title: "Open questions"
status: living
updated: 2026-12-24
related:
  - 06-decisions/decision-log.md
  - 04-architecture/hosting.md
  - 03-content/audio-and-voices.md
  - 02-brand/naming-and-trademark.md
---

# Open questions

When a question is answered, record it in the [decision log](../06-decisions/decision-log.md) and remove it from this list.

| # | Question | Needed by | Notes |
|---|---|---|---|
| 1 | Who records the first human voices (you, a teacher, a voice actor)? | M4–M5 | TTS covers everything until then. See [audio & voices](../03-content/audio-and-voices.md) |
| 2 | API server: Oracle Always-Free or Hetzner? | M3 | See [hosting](../04-architecture/hosting.md). Suggestion: try Oracle Free, fall back to Hetzner. **Wait for the lawyer's advice on storing data outside Vietnam** |
| 4 | Legal: child's own consent from age 7, age check, whether learning progress is sensitive data, filings, teacher consent, how long to keep unused data | Before the pilot | For the lawyer. See the [checklist](../05-policies/privacy-notice.md#legal-checklist) and [child access](child-access-spec.md#waiting-for-the-lawyer) |
| 3 | Final product name after the trademark check | Public launch | See [naming & trademark](../02-brand/naming-and-trademark.md) |
| 5 | Custom learning paths, lesson maker and AI help for parents: who approves, whose AI key, contributor code, uploads | Before planning the lesson maker (phase B) | Recommendations in the [proposal](custom-learning-paths-spec.md#choices-to-make). |
| 6 | Which text-to-speech source and voices for Vietnamese and English? | Before lessons get sound | [Comparison and proposed listening test](../03-content/text-to-speech-options.md), waiting for the user's review |
| 7 | Which AI provider and monthly limit for the Studio (lesson and scene drafts)? | Before M17 | None is connected yet. Only staff use it and no child data is sent. See the [outline](ai-access-spec.md#later-ai-inside-the-studio) |
| 8 | More languages as data in the Studio (M19): approve it, and which language first? | Before M19; blocks nothing | [Proposal](more-languages-spec.md#choices-to-make) and [plan](../08-delivery/languages-plan.md). The refactoring comes first as [M18](../08-delivery/m18-plan.md) |
| 10 | How long do we keep each single answer (`progress_event`)? Stars, attempts and later the learning record stay | Before the pilot | Recommendation: 12 months, then delete. Saves space and holds less data about children; ask the lawyer with question 4. See [finding 8](../04-architecture/database-design.md#findings-2026-12-24) |
