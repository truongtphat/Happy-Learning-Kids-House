---
category: content
title: "Bilingual model (EN + VI)"
status: decided
updated: 2026-12-24
related:
  - 03-content/audio-and-voices.md
  - 03-content/lesson-pack-format.md
---

# Bilingual model (EN + VI)

- **English is the default.** The language is set per child profile and the parent can switch it.
- **UI strings:** i18next resource files `en.json` / `vi.json`. No hard-coded user-facing text anywhere. The list of languages is in one place ([rule](../07-engineering/coding-standards.md#3-frontend-react--typescript)).
- **Lesson text:** every human-facing string is `{ "en": "...", "vi": "..." }` (see [lesson pack format](lesson-pack-format.md)).
- **Language Island** teaches **English**. Its lessons are in English, questions included ([rule](#questions-and-answers)).
- **Tiếng Việt** is the second path on Language Island. Its levels and lessons carry `contentLanguage: "vi"`: they are in Vietnamese, questions included. Levels with the same `contentLanguage` form one path with its own next lesson.
- **Math Island:** the whole lesson exists in both languages and follows the child.
- **Fonts** must render Vietnamese diacritics (Baloo 2 + Nunito, self-hosted subsets with Vietnamese glyphs).
- Machine translations must be reviewed by a human before publishing (see [content workflow](content-workflow.md)).

## Questions and answers
**Rule from the user (2026-12-24): a question and its answers are always in the same language.** Built with [M20](../08-delivery/m20-plan.md); until then the app still shows questions of language lessons in the child's language.

| Lesson | Question, hint, praise and answers | Help button |
|---|---|---|
| Teaches a language (English, Tiếng Việt) | In that language | The question in the child's language, only if that is another one |
| Teaches a subject (Math) | In the child's language | None |

- Buttons and menus stay in the child's language.
- Help is free: no fewer stars, no remark. **Why it exists:** many children of 6 cannot read or understand a question in a language they are only starting to learn.
- No lesson asks for a translation, because that needs two languages.

## Vietnamese wording
- Speaking to the child: "con", never "em". Speaking to an adult about their child: "bé"; to the adult: "bạn".
- Avatar: "ảnh đại diện".
