---
category: delivery
title: "M20-03 Studio: new lesson with its language"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m20-plan.md
  - 08-delivery/roadmap-tasks.md
id: M20-03
milestone: M20
feature: M20-FB
type: build
wave: 4
depends_on: [M20-02, M20-04]
model: main
owns: [apps/admin/src/]
---

# M20-03 Studio: new lesson with its language

## Goal
An author creates a lesson and says what it teaches.

## Files
| File | Purpose |
|---|---|
| `features/lessons/NewLessonScreen.tsx` | the form, address `/lessons/new` |
| `features/lessons/level-choice.ts` | pure: levels for "a subject" or one language |
| `features/lessons/LessonListScreen.tsx`, `LessonTable.tsx`, `filter-lessons.ts` | "New lesson" button; language in the row; filter "Teaches" |
| `features/editor/MetadataForm.tsx` | shows what the lesson teaches, not editable |
| `features/preview/LivePreview.tsx` | label "Child's language" |

## The form
1. Title in English and Vietnamese.
2. "What does this lesson teach?" *A subject* or *A language*, then which one. Nothing is chosen at the start.
3. Level: only those that fit. Subject: levels without a language, outside Language Island. Language Island's levels without one teach English.
4. "Create the draft" opens the editor.

## Rules
- After changing the answer to 2, a level that no longer fits is cleared.
- In the editor, the text field of the lesson's language comes first. Both stay required, because the lesson format needs both; children see only the first.
- Reviewers do not see the button.
- Texts from the [plan](../../m20-plan.md#new-texts), in both languages.

## Tests to write
| Test file | Asserts |
|---|---|
| `level-choice.test.ts` | subject, English, Vietnamese; no level |
| `NewLessonScreen.test.tsx` | the levels follow the answer; cleared level; errors from the API; keyboard only |
| `LessonListScreen.test.tsx`, `filter-lessons.test.ts` (add) | button by role; filter |
| `MetadataForm.test.tsx` | language shown, not editable |

## Checks
`pnpm --filter admin test`, `build` · `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report

Done 2026-12-24.
- The language stands in the heading of each level, not in every row: all lessons of a level teach the same.
- Only languages that have a level are offered.
- The rule "Language Island without a language teaches English" existed in the kids app only. It is now `taughtLanguage` in `packages/language`, used by both apps.
- Three texts are new and not in the approved list ([plan](../../m20-plan.md#new-texts)).
