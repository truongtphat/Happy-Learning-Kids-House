---
category: delivery
title: "Languages plan (proposal): languages as data"
status: draft
updated: 2026-12-24
related:
  - 01-product/more-languages-spec.md
  - 08-delivery/m18-plan.md
  - 08-delivery/m14-plan.md
  - 08-delivery/m15-plan.md
  - 08-delivery/m16-plan.md
---

# Languages plan (proposal): languages as data

**Proposal, not approved, nothing is built.** What it does for users: [spec](../01-product/more-languages-spec.md). Full task cards are written after approval and before work starts.

It builds on [M18](m18-plan.md), which puts all language handling into one place and is planned on its own. M19 would come after M16. The source behind `useLanguage()` and the API's list then changes from the code to the published list; screens do not change. That is the test of a good M18.

**Before it comes [M20](m20-plan.md):** new lessons with a language in the Studio, and questions in the same language as the answers.

## M19: order of work
| Wave | Card | Content |
|---|---|---|
| 1 | M19-00 | Your approval of full cards, texts and the first language |
| 2 | M19-01 | API: tables `language`, `translation_source`, `translation` and `child_language` ([design](../01-product/more-languages-spec.md#data)), rules, permissions |
| 2 | M19-02 | Format of translation files; joining them with lesson, catalog and app texts |
| 3 | M19-03 | API: progress, "check again", publishing files |
| 3 | M19-04 | Kids: download, keep offline, join, fall back |
| 4 | M19-05 | Studio: Languages screen |
| 4 | M19-06 | Studio: translate and review, app texts and lessons |
| 4 | M19-07 | Kids: the adult switches languages on for a child; the child changes between them on the map; also welcome and settings |
| 5 | M19-08 | Studio: preview in a draft language; added languages in the form of M20, with their own path on the island |
| 5 | M19-09 | Voices and speech for added languages |
| 6 | M19-TA | Gate: a made-up test language from adding to offline play, one translated lesson and one that teaches it, switched by the child, **with no code change** |
| 7 | M19-10 | You add the first real language |
| 8–9 | M19-11, M19-12 | Security review · milestone review |

## Effect on approved plans
None before M19 starts. Texts of the Art corner (M14) and scene names (M15) can then be translated like the catalog, and a tool for proposing translations joins the AI tools of M16.

## Limits
- First-screen code stays ≤ 150 KB. The list of languages and the join must stay small; downloaded texts are not part of it.
- One language's app texts ≤ 40 KB; only languages in use are downloaded.
- The app never waits for a language file: it starts in English or Vietnamese and changes when the file is there.

## Risks
| Risk | Answer |
|---|---|
| Building for languages nobody uses | M19 needs a named first language |
| Poor translations reach children | Reviewed texts only; anything else is shown in English |
| A bad translation file | Checked at publishing and again in the app; shown as text only, never as HTML; the last good file stays |
| A translation is lost when an English text changes | It is kept and marked "check again" |
