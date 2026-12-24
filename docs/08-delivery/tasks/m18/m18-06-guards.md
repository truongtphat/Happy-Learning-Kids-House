---
category: delivery
title: "M18-06 Guards against new fixed pairs"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-06
milestone: M18
feature: M18-FC
type: build
wave: 5
depends_on: [M18-03, M18-04, M18-05]
model: main
owns: [eslint.config.js, .claude/skills/i18n-check/, docs/07-engineering/coding-standards.md, docs/03-content/bilingual-model.md, api/tests/DreamyLearn.Api.Tests/Languages/]
---

# M18-06 Guards against new fixed pairs

## Goal
The next fixed pair is refused by a check, not found in a review.

## Changes
| File | Change |
|---|---|
| ESLint config | `no-restricted-syntax` for app, package and content code |
| `Languages/NoFixedLanguageTests.cs` | no `"vi"` in `api/src/**/*.cs` outside `Features/Languages/` and `Migrations/` |
| `i18n_check.py` | reads the languages from the file names in `locales/`; compares each with English |
| `coding-standards.md` | two lines: where languages live, and what the guards refuse |
| `bilingual-model.md` | link to that rule |

```js
// Comparing with a language, listing languages, or a type of them: use @dreamylearn/language.
'BinaryExpression[operator=/^[!=]==?$/] > Literal[value=/^(en|vi)$/]'
'ArrayExpression > Literal[value="vi"]'
'TSUnionType > TSLiteralType > Literal[value="vi"]'
```
Not checked: `packages/language`, tests, `testing/` folders, `e2e/`, text files and lesson content.

## Checks
- Each rule is tried once with a wrong line, which is refused, then removed.
- `i18n_check.py` prints the same as before. No existing line needs an exception; if one does, explain it here.
- `pnpm test` · `dotnet test api/DreamyLearn.slnx` · docs check. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Report

Done 2026-12-24 by the main agent. The lint rule refuses all four wrong lines tried (list, type, both directions of comparing) and no existing line needs an exception. `i18n_check.py` prints the same as before and finds a key that is missing in Vietnamese. `NoFixedLanguageTests` passes.
