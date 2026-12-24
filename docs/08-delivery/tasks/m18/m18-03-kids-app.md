---
category: delivery
title: "M18-03 Kids app uses the shared languages"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-03
milestone: M18
feature: M18-FB
type: build
wave: 4
depends_on: [M18-02]
model: main
owns: [apps/kids/src/, apps/kids/package.json]
---

# M18-03 Kids app uses the shared languages

## Goal
No kids screen works out the language by itself.

## Changes
| File | Change |
|---|---|
| `shared/i18n/i18n.ts` | only `startI18n({ en, vi })` with the app's texts |
| `shared/i18n/localize.ts` and its test | removed; imports come from the package |
| `TryScreen`, `IslandScreen`, `LessonRun`, `MyPathScreen`, `DashboardScreen`, `LessonPicker`, `PathEditor`, `WorldMapScreen` | `useLanguage()` |
| `WelcomeScreen` | `otherLanguage(language)` |
| `ChildForm`, `SettingsScreen`, `use-preview-lesson` | `LANGUAGES`, `isLanguage` |
| `parent/paths/find-lessons.ts` | `allTexts(title)` |
| `voice-catalog.ts`, `voice-resolver.ts` | type from the package |

## Stays
- `contentLanguage()` and `pathLanguage()`: "Language Island teaches English" is a rule about content, not a default.
- `PreviewScreen` changes the language without saving it.
- `MyPathScreen` title `{ en: path.title, vi: path.title }` becomes `{ en: path.title }`; the fallback shows the same text.

## Checks
- The tests of M18-01 pass **unchanged**. A test that has to be edited to pass is a behavior change: stop and look. Only import lines of tests may change.
- `pnpm --filter kids test`, then `build` and `size`: not above 137 KB (136.4 today).
- `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report

Done 2026-12-24 by the main agent. 576 tests pass; in tests only import paths changed, including the mocked module in `SettingsScreen.test.tsx`. First download 136.46 KB (136.4 before). `localize.test.ts` moved to the package.
