---
category: product
title: "More languages without a code change (proposal)"
status: draft
updated: 2026-12-24
related:
  - 08-delivery/languages-plan.md
  - 03-content/bilingual-model.md
  - 03-content/audio-and-voices.md
  - 01-product/vision-and-decisions.md
  - 05-policies/privacy-notice.md
---

# More languages without a code change (proposal)

**Proposal, not approved, nothing is built.** It would change the key decision "Bilingual EN + VI". Order of work: [languages plan](../08-delivery/languages-plan.md). The refactoring it needs first is planned on its own: [M18](../08-delivery/m18-plan.md).

## Goal
An admin adds a language such as French in the Studio, has it translated, and publishes it. No code change and no app release. English and Vietnamese work as today.

**Required by the user (2026-12-24):** a new language can be added to lesson content without a code change, and children can switch to it to learn.

**Try it:** the [prototype](../02-brand/languages-prototype/index.html) covers adding, translating, reviewing and publishing in the Studio, the adult's choice, the child's language button, and a new lesson with its language. Its French and Spanish are unreviewed samples.

## How it works for you
1. **Add:** on a new Languages screen, choose the language from a list. It starts as a draft that only staff see.
2. **Translate:** app texts and lesson texts appear beside the English, with progress for each. Vietnamese can be shown too.
3. **Check:** a person who knows the language marks each text as reviewed. The preview plays any lesson in the draft language.
4. **Publish:** families can choose it the next time they are online. It then works offline.
5. **Hide:** a language can be hidden again. Nobody new can choose it; children who use it keep it until an adult changes it.

## How it works for a child
- The map has a language button with each language's own name. It shows only the languages the adult switched on for this child; with one language there is no button.
- After switching, app texts, lesson texts and sound use that language. Progress and stickers stay: it is the same lesson.
- It works offline for languages already on the device. One that is not there yet is shown as "needs internet".
- Not inside a lesson: the change applies from the next lesson, so a question never changes while the child thinks.

Today only an adult changes a child's language, in the grown-ups area. This would be a new rule for the [bilingual model](../03-content/bilingual-model.md).

## Learning in a language, or learning the language
| | Example | What it needs |
|---|---|---|
| **In** French | The counting lesson, all in French | Translations of existing lessons |
| **French itself** | French letters and words, as Tiếng Việt is today | New lessons marked "teaches French". They form their own path on Language Island |

Both work without a code change: `contentLanguage` accepts any language from the list, and the Studio gets a field for it, which is missing today. The lessons themselves still have to be written and reviewed.

## The language of a lesson
**Asked for by the user (2026-12-24):** whoever creates a lesson sets its language. "Language" means three things:

| Choice | Decided by | Today |
|---|---|---|
| What the lesson **teaches**: words the child reads, hears and answers | The creator | In the format (`contentLanguage`), used by 24 lessons; no field in the Studio |
| The language of **questions, hints and answers** | Follows from the first: all the same ([rule](../03-content/bilingual-model.md#questions-and-answers)) | Questions and hints follow the child |
| The language of the **help button** and of all buttons | The child or adult | No help button |

**In the Studio** a new lesson asks one question, "What does this lesson teach?": *a subject* (everything in the child's own language) or *a language*, and which one. The Studio then offers **only levels that match**, because levels with the same language form one path; a French lesson can never land among the English ones. Afterwards the language is fixed: another language means another lesson.

| Lesson for | Texts needed |
|---|---|
| Everyone | English and Vietnamese, as today; reviewed. In a language lesson one of them is the help text |
| Own child or class ([lesson maker](custom-learning-paths-spec.md), not decided) | One language is enough; then there is no help button |

- The adult sees a lesson's languages before giving it to a child. If the child's language is missing, the lesson shows one it has; it never fails.
- A language without a voice is marked in the form: children who cannot read yet need sound ([options](../03-content/text-to-speech-options.md)).
- Staff only publish a language that someone on the team can review.

Planned as [M20](../08-delivery/m20-plan.md); other languages follow with M19.

## Two kinds of language
| | Built in: English, Vietnamese | Added: any other |
|---|---|---|
| App texts | In the app | Downloaded once, kept for offline use |
| Lesson texts | Inside the lesson, as today | In a translation file beside the lesson |
| Needed before a lesson is published | Yes | No; a missing text is shown in English |
| Added by | Developers | Admin in the Studio |

**Why translation files beside the lesson:** a published lesson version never changes. French inside the lessons would mean a new version of all 83, and every child would download French. With separate files nothing is published again, and only children who use French download it.

The app joins both when a lesson opens. Screens ask for "this text in this language" and never know where it came from.

## Rules
- **English is the source and the last fallback.** A missing text never stops a lesson.
- Each translation remembers the English it was made from. When the English changes, it is marked "check again"; until then children see the English text, not an outdated one.
- Texts belong to the ids inside a lesson (activity, choice, pair), not to their position, so moving an activity keeps its translations.
- What a lesson teaches is not translated. An English word stays English; in Tiếng Việt lessons only the instructions are translated.
- Placeholders such as `{{count}}` must match the English. HTML and links are refused.
- Plural forms follow the language: some need more forms than English.
- Sound: the chosen voice, another voice of that language, then text. English sound is never played for a French instruction.
- Machine translation may make a draft, but only a person can mark it as reviewed.

## What still needs more than data
| Case | Why |
|---|---|
| Chinese, Japanese, Korean, Thai, Arabic and similar | Our two fonts do not have these letters; Arabic also needs a mirrored layout. The list offers only languages our fonts cover |
| Privacy notice and consent | A legal text. Each language needs a lawyer's review; until then parents see it in English or Vietnamese |
| New screens | Their texts appear in English until translated |

## Data
| Where | Fields |
|---|---|
| `language` | `code, name, english_name, status: draft, published, hidden, published_at?` |
| `translation_source` | `id, scope: app, catalog, lesson, lesson_id?, key, text, text_hash`; unique per scope, lesson and key |
| `translation` | `source_id, language_code, text, made_from_hash, state: draft, reviewed, reviewed_by?, updated_at`; key: source and language |
| `child_language` | `child_id, language_code, voice_id?`; replaces the fixed columns for an English and a Vietnamese voice |
| Published files | list of languages; for each language the app texts, the catalog texts and one file per lesson version. File names carry a hash of the content |
| Device | the files of the languages in use |

Another language is only more rows. Each English text is stored once, so "check again" means that `made_from_hash` differs from `text_hash`. Children never read these tables: publishing writes them into files ([rules](../04-architecture/database-design.md)).

About a child, only the list of languages the adult switched on is new; the chosen language is already stored.

## Not included
Studio menus in other languages, right-to-left layout, more fonts, translators' own accounts, automatic translation, translated landing page.

## Choices to make
| # | Question | Recommendation |
|---|---|---|
| 1 | When? | **Answered 2026-12-24 for the refactoring: before M14.** The feature: after M16 |
| 2 | Is Vietnamese still required for every lesson? | Yes. Added languages are optional |
| 3 | Can a language be published before all is translated? | All app texts must be reviewed; lessons may follow, with the share shown to parents |
| 4 | Studio menus | Stay English and Vietnamese; only staff see them |
| 5 | May children switch language themselves? | Yes, between the languages the adult switched on |
| 6 | Which language first? | Name one, so the plan is tested with a real case. Without a real need, leave it at the refactoring |
| 7 | New lessons with a language in the Studio (M20): when? | **Answered 2026-12-24:** right after M18, before M14 ([plan](../08-delivery/m20-plan.md)) |

## If you approve
Entry for the [decision log](../06-decisions/decision-log.md):

> **English and Vietnamese are built in; more languages are added as data in the Studio.** English is the source and the fallback, Vietnamese stays required, added languages are optional. Replaces "Bilingual EN + VI" as a fixed pair.

[Vision & decisions](vision-and-decisions.md), the [bilingual model](../03-content/bilingual-model.md), the i18n rule in `AGENTS.md`, and the `i18n-check` and `author-lesson` skills change with it.
