---
category: delivery
title: "M18-04 Studio uses the shared languages"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-04
milestone: M18
feature: M18-FB
type: build
wave: 4
depends_on: [M18-02]
model: main
owns: [apps/admin/src/, apps/admin/package.json]
---

# M18-04 Studio uses the shared languages

## Goal
Fields, checks and lists of the Studio come from the one list.

## Changes
| File | Change |
|---|---|
| `shared/i18n/i18n.ts` | only `startI18n({ en, vi })` |
| `lessons/lesson-title.ts` | removed; `localize()` instead of `pickTitle()` |
| `LessonTable`, `AppLayout` | `otherLanguage()` |
| `VoiceForm`, `MediaLibraryScreen`, `UploadForm`, `LivePreview` | `LANGUAGES`; labels of the preview are the codes in capitals |
| `editor/LocalizedTextField.tsx` | one input per language in a loop; the warning for every language except the default |
| `editor/lesson-checks.ts` | loop over `LANGUAGES`; a plain label is checked once, as English |
| `editor/CommonActivityFields.tsx` | `isBlank` = `allTexts()` has no filled text |
| `editor/ActivityOutline.tsx` | `localize()`, and still English when the Vietnamese is an empty text |
| `lessons/filter-lessons.ts` | `allTexts(title)` |

```tsx
// Full keys, so i18n-check still finds unused ones; the compiler asks for each language.
const FIELD_LABELS: Record<Language, string> = {
  en: 'editor.fields.enLabel',
  vi: 'editor.fields.viLabel',
};
```

## Rules
- Texts, ids for tests (`data-field`), focus order and layout stay.
- An empty text in an added language is left out of the lesson, never stored as `""`; English is always stored.

## Checks
- The tests of M18-01 pass **unchanged**. A test that has to be edited to pass is a behavior change: stop and look.
- `pnpm --filter admin test` and `build`; `i18n_check.py` → no new line. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report

Done 2026-12-24 by the main agent. 234 tests pass, in tests only import paths changed; build works; `i18n_check.py` prints the same. Both inputs of `LocalizedTextField` now have the same markup (label above input), which looks the same as before.
