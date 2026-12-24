---
category: delivery
title: "M18-02 Shared package for languages"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-02
milestone: M18
feature: M18-FA
type: build
wave: 3
depends_on: [M18-01]
model: main
owns: [packages/language/, packages/lesson-schema/, pnpm-lock.yaml]
---

# M18-02 Shared package for languages

## Goal
One small package knows the languages. The lesson schema uses it and behaves as before.

## Files
| File | Purpose |
|---|---|
| `packages/language/package.json` | `@dreamylearn/language`, set up like `packages/ui`; exports `.` and `./i18n`; `i18next`, `react-i18next`, `react` as peer dependencies, needed only by `./i18n` |
| `src/languages.ts` | list, type, `toLanguage`, `otherLanguage` |
| `src/localized-text.ts` | text types, `localize`, `allTexts` |
| `src/index.ts` | exports of the two files above |
| `src/i18n.ts` | `startI18n`, `changeLanguage`, `useLanguage` |
| `lesson-schema/src/content-language.ts`, `pack-manifest.ts`, `localized-text.ts` | use the package |

## Content
```ts
// languages.ts
export const LANGUAGES = ['en', 'vi'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE = 'en' satisfies Language;
export function isLanguage(value: unknown): value is Language
export function toLanguage(value: unknown): Language          // not in the list → DEFAULT_LANGUAGE
export function otherLanguage(current: Language): Language     // the next in the list, for the switch buttons

// localized-text.ts
export type LocalizedText = { en: string } & Partial<Record<Language, string>>;
export type TranslatableText = string | LocalizedText;
export function localize(text: TranslatableText | undefined, language: Language): string  // moved from the kids app
export function allTexts(text: TranslatableText): string[]     // for searching; missing ones left out

// i18n.ts
export function startI18n(texts: Record<Language, object>): typeof i18n   // today's init, same storage key
export function changeLanguage(language: Language)                       // moved as it is
export function useLanguage(): Language                                  // toLanguage(useTranslation().i18n.language)
```
`Record<Language, object>` makes the compiler demand a text file for each language.

## Rules
- `.` imports nothing, neither zod nor React.
- `languageSchema` and `contentLanguageSchema` become `z.enum(LANGUAGES)`, written once. `lesson-schema` keeps exporting `Language`, `ContentLanguage` and `LocalizedText`, so nobody else has to change here.
- `localizedTextSchema` and `audioSlotSchema` keep their explicit `en` and `vi`. **Do not** turn them into a record: a record refuses unknown languages, today they are dropped. The compiler checks `localizedTextSchema` against `LocalizedText`.

## Tests to write
| Test file | Asserts |
|---|---|
| `languages.test.ts` | known, unknown, empty and `null` values; `otherLanguage` goes around |
| `localized-text.test.ts` | the cases of `localize.test.ts`; `allTexts` with one, two and plain |
| `i18n.test.tsx` | `useLanguage` changes with the language |
| `lesson-schema/src/lesson-pack.test.ts` (add) | an unknown language inside a text or an audio slot is dropped, not refused |

## Checks
- `dist/lesson-pack.schema.json` and `dist/scene.schema.json` are the same before and after (compare the files).
- `pnpm test` · `pnpm --filter @dreamylearn/content validate` → 83 lessons, 2 scenes. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report
Done 2026-12-24 by the main agent. The schema files are byte for byte the same; 83 lessons and 2 scenes valid. The new test for an unknown language also passes on the old schema. Added `lesson-schema/src/language.ts`, so `languageSchema` is written once without `content-language.ts` depending on the manifest.
