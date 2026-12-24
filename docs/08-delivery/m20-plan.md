---
category: delivery
title: "M20 plan: lessons with a language"
status: draft
updated: 2026-12-24
related:
  - 01-product/more-languages-spec.md
  - 03-content/bilingual-model.md
  - 04-architecture/database-design.md
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
---


# M20 plan: lessons with a language

**The user chose on 2026-12-24 to do this right after M18, before M14. The cards wait for approval ([M20-00](tasks/m20/m20-00-approve-plan.md)); nothing is built.**

## Goal
1. **Questions and answers are in the same language** ([rule](../03-content/bilingual-model.md#questions-and-answers)), with a help button in the child's own language.
2. Whoever creates a lesson in the Studio says what it teaches ([spec](../01-product/more-languages-spec.md#the-language-of-a-lesson)).
3. The database gaps found on 2026-12-24 are closed ([findings 1 to 6](../04-architecture/database-design.md#findings-2026-12-24)).

Try it: [prototype](../02-brand/languages-prototype/index.html), Studio → New lesson.

## What changes
| Today | After M20 |
|---|---|
| In a language lesson the question follows the child, the answers follow the lesson | Both follow the lesson. Math stays as it is: both follow the child |
| A child who does not understand the question is stuck | Help button: the question in the child's language |
| Lessons come only from the import | "New lesson" in the Studio, in a level that fits its language |
| Signing out and account deletion search every session | They use an index; expired sessions are deleted |

## Order of work
| Wave | Cards |
|---|---|
| 1 | M20-00 your approval |
| 2 | M20-01 database · M20-04 kids: one language per question |
| 3 | M20-02 API: create a lesson · M20-05 content: the four mixed questions |
| 4 | M20-03 Studio: new lesson |
| 5 | M20-TA gate |
| 6–7 | M20-06 security review · M20-07 milestone review |

## New texts
To be approved in M20-00. All Vietnamese is `TODO(review-vi)`.

| Where | Key | English | Tiếng Việt |
|---|---|---|---|
| Kids | `lesson.help` | Help in English | Xem bằng tiếng Việt |
| Kids | `lesson.helpHide` | Hide help | Ẩn trợ giúp |
| Studio | `newLesson.title` | New lesson | Bài học mới |
| Studio | `newLesson.teaches` | What does this lesson teach? | Bài học này dạy gì? |
| Studio | `newLesson.subject` | A subject, such as Math | Một môn học, ví dụ Toán |
| Studio | `newLesson.subjectHelp` | Everything is in the child's own language. | Mọi nội dung đều bằng ngôn ngữ của bé. |
| Studio | `newLesson.language` | A language | Một ngôn ngữ |
| Studio | `newLesson.languageHelp` | Questions and answers are in that language. | Câu hỏi và câu trả lời đều bằng ngôn ngữ đó. |
| Studio | `newLesson.level` | Level | Cấp độ |
| Studio | `newLesson.create` | Create the draft | Tạo bản nháp |
| Studio | `lessons.teaches` | Teaches | Dạy |
| Studio | `editor.preview.childLanguage` | Child's language | Ngôn ngữ của bé |

`lesson.help` is written in the child's language and names it: the two columns are two different buttons, not a translation of each other.

**Four questions** are replaced, because they ask for a translation and so need two languages ([M20-05](tasks/m20/m20-05-mixed-questions.md)).

## Out of scope
New levels and full checks of lesson content on the server ([M16-02](tasks/m16/m16-02-lessons-api.md)), other languages ([M19](languages-plan.md)), lessons by parents and teachers ([lesson maker](../01-product/custom-learning-paths-spec.md)), changing the language of an existing lesson, voices.

## Effect on other plans
- **[M21](m21-plan.md)** follows M20, then M14.
- **M16-02** no longer creates lessons; it extends what M20-02 builds.
- **M19** adds its languages to the same form. For lessons that teach a language, translations are only needed for the help button.

## Risks
| Risk | Answer |
|---|---|
| A child of 6 does not understand an English question, and there is no sound yet | Help button from the first question on; watch it in the pilot. Sound is [open question 6](../01-product/open-questions.md) |
| More text and buttons on a small phone | Help shares the place of the Listen button; checked on the smallest phone in both directions |
| Existing data breaks a new unique key | The migration checks first and stops with a clear message |
| Studio lessons and the import collide | The import finds lessons by name in the whole app and stops when a name belongs to another level |
