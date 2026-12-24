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
**Rule from the user (2026-12-24): a question and its answers are always in the same language.** Built in [M20-04](../08-delivery/tasks/m20/m20-04-one-language.md).

| Lesson | Question, hint, praise and answers |
|---|---|
| Teaches a language (English, Tiếng Việt) | In that language |
| Teaches a subject (Math) | In the child's language |

- Buttons and menus stay in the child's language.
- **No help button in the child's language** (user, 2026-12-24). Questions in language lessons must therefore be short and simple, with pictures that explain them; an adult can help.
- No lesson asks for a translation, because that needs two languages.

## Who decides the language
The **level** does. Whoever creates a lesson says what it teaches and gets only the levels that fit. The copy in the lesson content exists for the player, and the server refuses a draft, a review or a publication where it differs.

- A level without a language teaches English on Language Island and a subject elsewhere (`taughtLanguage` in `packages/language`, used by both apps).
- An unfinished draft may leave out `lessonId`, `island` or `level`. A missing language already means "none", so it must be right from the start.
- The language of an existing lesson cannot be changed; children's progress belongs to it.

## Vietnamese wording
- Speaking to the child: "con", never "em". Speaking to an adult about their child: "bé"; to the adult: "bạn".
- Avatar: "ảnh đại diện".
