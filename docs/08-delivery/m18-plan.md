---
category: delivery
title: "M18 plan: one place for languages"
status: decided
updated: 2026-12-24
related:
  - 08-delivery/languages-plan.md
  - 07-engineering/testing-and-refactoring.md
  - 07-engineering/coding-standards.md
  - 08-delivery/roadmap-tasks.md
---

# M18 plan: one place for languages

**The user chose on 2026-12-24 to do this before M14. The user approved the plan and its cards on 2026-12-24 ([M18-00](tasks/m18/m18-00-approve-plan.md)).**

## Goal
The code handles English and Vietnamese in one place instead of about 25. It is a refactoring: families and staff see no difference. It is useful by itself; [adding more languages](languages-plan.md) (M19) stays a proposal.

**To see it:** the [languages prototype](../02-brand/languages-prototype/index.html), tab "M18: what changes", shows the only visible difference ([M18-07](tasks/m18/m18-07-unknown-language.md)). Its other tabs show the proposals M19 and M20.

## What is wrong today
| Problem | Where | After M18 |
|---|---|---|
| `i18n.language === 'vi' ? 'vi' : 'en'` repeated | 8 kids screens, Studio preview | `useLanguage()` |
| The language setup exists twice, line for line | `shared/i18n/i18n.ts` in both apps | One setup; each app gives its texts |
| The list of languages written again and again | Studio voice form, media screen, upload form; two lists in the lesson schema | `LANGUAGES` |
| "The other language" worked out by hand | Welcome screen, Studio menu, lesson table | `otherLanguage()` |
| The same field and check written once per language | `LocalizedTextField`, `lesson-checks`, `CommonActivityFields` | One loop |
| Several ways to pick or search a text | `localize`, `pickTitle`, `find-lessons`, `filter-lessons` | `localize()` and `allTexts()` |
| Fixed checks and lists in the API; two copies of the code that reads a title | `AuthRequests`, `ChildRequests`, `MediaRequests`, `VoiceRequests`, `TtsPlanner`; `CatalogMapper`, `LessonResponses` | `SupportedLanguages`, `LocalizedTextJson` |
| One unknown language makes the whole catalog or lesson pack invalid | Kids app, when it loads files | Only that part is left out ([M18-07](tasks/m18/m18-07-unknown-language.md)) |

## Target
| Part | Holds |
|---|---|
| `packages/language/` (new) | The list, `Language`, `LocalizedText`, `toLanguage()`, `otherLanguage()`, `localize()`, `allTexts()`. No dependencies, so it is small enough for the first screen |
| `packages/language/i18n` (second entry) | The shared i18next setup, `changeLanguage()`, `useLanguage()` |
| `packages/lesson-schema` | Takes the list and types from there and exports them as before |
| `api/.../Features/Languages/` | `SupportedLanguages`, `LocalizedTextJson` |

**Kept in step by tests:** the app's text files (`en.json`, `vi.json`) are the common reference. The TypeScript compiler demands a text file for each language in the list; an API test compares its own list with the file names. A lint rule and an API test refuse new fixed pairs.

## Changed since the first draft
Found while writing the cards:
1. **No shared `languages.json`.** The API's Docker build sees only `api/`, so a file in `packages/` would break the deployment. A test compares the lists instead.
2. **The API's text type stays `{ en, vi }`.** It is right today and would still be right with M19, whose added languages live in separate files. So no answer of the API, no generated client and no card of M14 to M16 changes.
3. The app's default voices are already looked up by language; nothing to do.

## Order of work
| Wave | Cards |
|---|---|
| 1 | M18-00 your approval |
| 2 | M18-01 missing tests for today's behavior |
| 3 | M18-02 `packages/language` |
| 4 | M18-03 kids app · M18-04 Studio · M18-05 API |
| 5 | M18-06 guards against new fixed pairs |
| 6 | M18-07 unknown language |
| 7 | M18-TA gate |
| 8–9 | M18-08 security review · M18-09 milestone review |

## Rules
- Tests are green before and after each card; no test is weakened ([safe refactoring](../07-engineering/testing-and-refactoring.md)).
- Behavior changes only in M18-07, on its own.
- The lesson format, the 83 lessons, the database and the API's answers do not change.
- No new user-facing text, so nothing to translate or review.

## Out of scope
Adding a language, a Languages screen, downloading texts, children switching language, setting the language a lesson teaches: all in the [languages plan](languages-plan.md) (M19, M20). Also names for things that are English by meaning, such as "Language Island teaches English".

## Effect on other plans
[M20](m20-plan.md) and [M21](m21-plan.md) follow, then M14. Nothing else in M14 to M17 changes; their new code uses `packages/language` from the start.

## Risks
| Risk | Answer |
|---|---|
| Many files are touched and Vietnamese breaks | Missing tests first, one app per card, gate in both languages |
| The first screen grows | Size measured in M18-02, M18-03 and the gate; limit 150 KB, 136.4 KB today |
| The Studio's checks change by accident | Their tests pin path, order and text of each message |
| M14 waits | M18 is kept to what is worth doing without M19 |
