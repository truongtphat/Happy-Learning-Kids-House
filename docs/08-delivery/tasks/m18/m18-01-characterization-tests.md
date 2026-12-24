---
category: delivery
title: "M18-01 Tests for today's language behavior"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-01
milestone: M18
feature: M18-FA
type: build
wave: 2
depends_on: [M18-00]
model: main
owns: [apps/kids/src/shared/i18n/, apps/kids/src/features/parent/ChildForm.test.tsx, apps/admin/src/, api/tests/DreamyLearn.Api.Tests/]
---

# M18-01 Tests for today's language behavior

## Goal
Today's behavior is fixed by tests before any code moves. No production code changes.

Already tested, so not repeated: switching and remembering on the welcome screen, map, island, lesson and dashboard in Vietnamese, `localize`, voice choice, the text-to-speech plan, `fr` refused for accounts, children and voices.

## Tests to write
| Test file | Asserts |
|---|---|
| `kids/shared/i18n/i18n.test.ts` | saved `vi` starts in Vietnamese; nothing saved, or `fr` saved, starts in English; `changeLanguage` saves the choice and sets `<html lang>`; a text missing in Vietnamese is shown in English |
| `admin/shared/i18n/i18n.test.ts` | the same four |
| `kids/features/parent/ChildForm.test.tsx` | a new child starts with English; an existing one with their own language; both languages offered |
| `admin/features/editor/LocalizedTextField.test.tsx` | two inputs with today's labels; warning only for missing Vietnamese; none when `optional` and both empty; clearing Vietnamese leaves the key out; `lang` and `data-field` values |
| `admin/features/editor/CommonActivityFields.test.tsx` | an emptied hint is removed; a hint with one language stays |
| `admin/features/editor/ActivityOutline.test.tsx` | prompt in the Studio's language; English when Vietnamese is missing or empty |
| `admin/features/editor/lesson-checks.test.ts` (add) | path, order (English before Vietnamese) and text key when both are missing; a plain label gives one check |
| `admin/features/lessons/LessonListScreen.test.tsx` (add) | main title in the Studio's language, second title in the other one |
| `admin/features/lessons/filter-lessons.test.ts` (add) | a lesson is found by its English and by its Vietnamese title, without accents |
| `admin/features/voices/VoiceForm.test.tsx`, `media/UploadForm.test.tsx`, `media/MediaLibraryScreen.test.tsx` (add) | the languages offered, in order |
| `Media/MediaRequestValidatorTests.cs` (add) | `en` and `vi` accepted, `fr` and `VI` refused |
| `Auth/AuthRequestValidatorTests.cs`, `Children/ChildRequestValidatorTests.cs` (add) | `vi` accepted, `VI` and `null` refused |

Look first whether a listed case already exists, and skip it if so. If a test shows that today's behavior is a bug, note it here and do not fix it in M18.

## Checks
All new tests pass on the unchanged code: `pnpm test`, `dotnet test api/DreamyLearn.slnx`. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report
Done 2026-12-24 by the main agent. All listed cases written; none existed before except the refusal of `fr` for accounts and children. No production code changed. Web suites and 470 API tests pass; lint, format and types are clean.

**Seen, not changed:** `<html lang>` is only set when the language is switched, not when the app starts in a saved Vietnamese. A screen reader may then read Vietnamese with an English voice.
